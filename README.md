# Snitch

**Self-hosted search engine for your gaming clips: find what was said, who said it, and jump to the exact second.**

[![CI](https://github.com/thomas-bsn/snitch/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/thomas-bsn/snitch/actions/workflows/verify.yml)
[![License: MIT](https://img.shields.io/github/license/thomas-bsn/snitch)](LICENSE)
[![Go version](https://img.shields.io/github/go-mod/go-version/thomas-bsn/snitch?filename=app%2Fgo.mod)](app/go.mod)
[![Image on GHCR](https://img.shields.io/badge/image-ghcr.io-2496ED?logo=docker&logoColor=white)](https://github.com/thomas-bsn/snitch/pkgs/container/snitch)

After years of playing with friends, you end up with hundreds of hours of recorded clips and no way to find the moment someone said *that* line. Snitch transcribes every clip, recognises who is speaking, and makes the whole library searchable by words, meaning or person. Click a result and the player opens on the right second.

It runs on hardware you already own: a small NAS hosts the app and the search index, and your gaming PC's GPU does the heavy speech processing when it is on.

![Searching a phrase and jumping to the exact moment in the clip](.github/assets/demo.gif)

<sub>Screenshots use synthetic demo data: generated clips, text-to-speech voices and a simulated worker.</sub>

## Features

- **Clip ingestion**: resumable chunked uploads and read-only folder watching, SHA-256 deduplication, stable-file detection. Originals are never modified, moved or deleted.
- **Transcription** with word-level timestamps, a custom gaming vocabulary and per-track audio selection for multi-track recordings.
- **Hybrid search**: exact, full-text and fuzzy matching fused with semantic search over embeddings, filterable by date, source and person.
- **Speaker identification**: diarization, voice fingerprints and *Persons*, with human validation that propagates across the library without reprocessing any video.
- **Corrections**: edit transcripts and speaker attributions. Every change is attributed and versioned, and only the affected segments are reindexed.
- **Multi-user**: local accounts with admin approval, optional Discord login, three roles, an English and French UI, and WCAG 2.2 AA checks in the test suite.

| Clip transcript by speaker | Validating a voice |
| --- | --- |
| ![Clip page with speaker-coloured transcript](.github/assets/clip-transcript.png) | ![Listening to a voice excerpt and assigning it to a person](.github/assets/voice-validation.png) |

![Assigning an unknown voice to a person](.github/assets/voice-assign.gif)

## Architecture

```mermaid
flowchart LR
    user([Browser])

    subgraph NAS["NAS (always on, low memory)"]
        app["snitch<br/>single Go binary<br/>REST API + embedded React SPA + SSE"]
        db[("PostgreSQL 18<br/>+ pgvector<br/>data, job queues, vectors")]
        embed["Ollama<br/>CPU embeddings"]
        media[/"Clip folders<br/>(read-only)"/]
    end

    subgraph PC["Gaming PC (on demand, NVIDIA GPU)"]
        worker["snitch-worker<br/>Python: diarization,<br/>voice fingerprints, separation"]
        whisper["Whisper server<br/>(OpenAI-compatible)"]
    end

    user -- HTTPS --> app
    app --> db
    app --> embed
    app --> media
    worker -- "outbound HTTPS only<br/>scoped, revocable token<br/>claim / heartbeat / result" --> app
    worker --> whisper
```

- **One process on the NAS** ([ADR 0001](docs/adr/0001-monolithe.md)). A static Go binary serves the API, the React SPA and the live event streams, with no Node.js in production. The app container is capped at 384 MB.
- **PostgreSQL is the only stateful dependency** ([ADR 0002](docs/adr/0002-postgresql.md)). It holds the data, the job queues and the vector indexes. There is no Redis and no message broker.
- **The GPU worker is a pure HTTPS client.** It has no inbound port and no database access. When the PC is off, search keeps working and jobs simply wait.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Backend | Go 1.27, pgx, goose (144 migrations), kin-openapi, argon2id, AES-GCM |
| Frontend | React 19, React Router, Base UI, Tailwind CSS 4, Vite, TypeScript |
| Data | PostgreSQL 18, pgvector (HNSW, `halfvec`), Ollama embeddings |
| Worker | Python 3.12, PyTorch 2.8 / CUDA 12.8, pyannote.audio 4, NVIDIA NeMo, ffmpeg |
| Contract | One OpenAPI spec generating the Go server types, the TypeScript client and the Python client |
| Quality | Go tests with `-race` on a real PostgreSQL (Testcontainers), Playwright + axe-core, Python unittest |
| Delivery | Docker Compose, GitHub Actions, GHCR, actions pinned by SHA and images pinned by digest |

## Quick start

Requires Docker with Compose v2.

```sh
git clone https://github.com/thomas-bsn/snitch.git
cd snitch
docker compose up -d --build
docker compose logs app | grep "installation code"
```

Open <http://localhost:8080>, then enter the one-time installation code from the logs. It is valid for 15 minutes and works once. Then create the first account, which becomes the super-administrator.

No configuration is required. The database password and the encryption master key are generated on first start and kept in a dedicated Docker volume. `docker compose down` keeps your data, and `docker compose down -v` deletes it.

The quick start builds from source, so it works on both x86-64 and ARM machines (published images are `linux/amd64`). To process clips you also need a worker on a machine with an NVIDIA GPU. The UI generates a ready-to-run `compose.yaml` for it: see [the worker guide](docs/real-voice-worker.md) and [deployment](docs/deployment.md).

## Technical highlights

### A job queue with no broker, and a worker that never touches the database

The NAS has little memory and the GPU PC comes and goes. Jobs live in PostgreSQL and are claimed with `FOR UPDATE SKIP LOCKED`. Each claim carries a lease kept alive by heartbeats, and an expired lease returns the job to the queue. Failures back off exponentially, then reach a *dead* state an admin can retry. Results are written in a single transaction, so a crash mid-job can never produce duplicates. The worker only speaks HTTPS with a scoped, revocable token. This makes it safe to run on a personal machine. ([ADR 0002](docs/adr/0002-postgresql.md), [ADR 0029](docs/adr/0029-presence-du-worker-et-perte-de-lease.md), [ADR 0045](docs/adr/0045-boucle-de-claim-supervisee-et-distincte-de-la-presence.md))

### Hybrid search that survives a model change

Lexical search (normalised SQL full-text and accent-tolerant fuzzy matching) is fused with pgvector similarity using Reciprocal Rank Fusion. Each embedding model gets its own **partial HNSW index on `halfvec`**, which halves vector memory. Switching models rebuilds only the embeddings and never reprocesses video. The old index keeps serving queries until the new one is complete. If the embedding service is down, search falls back to lexical results instead of failing. ([Phase 4 spec](docs/specs/phase-4.md))

### Speaker attribution at word level, with humans in the loop

Diarization yields *local speakers* per clip, and people map them to *Persons*. When several voices overlap inside one transcript segment, each word goes to the speaker whose turn covers it most. Segments are therefore rendered as runs of speakers without being re-split ([ADR 0065](docs/adr/0065-attribution-des-paroles-au-mot.md)). Concurrency is enforced by the database: the first validation wins through a constraint, later users see who validated and can explicitly correct it, and every change is kept in history. Validated voice samples improve matching across the rest of the library without retraining any model. ([ADR 0011](docs/adr/0011-locuteurs-personnes-et-attributions.md))

### Contract-first across three languages

A single [`openapi.yaml`](contracts/openapi.yaml) generates the Go server types, the TypeScript client and the Python worker client. CI fails if any generated file drifts from the contract, and if any error code a handler can return lacks an English or French message. A breaking change to an endpoint shows up as a type error in Go and TypeScript, not as a runtime surprise. ([ADR 0003](docs/adr/0003-contrat.md))

### Build once, test once, promote by digest

On `main`, each image is built a single time and pushed **by digest only**, with no tag that anyone could pull by accident. That exact digest is then pulled and smoke-tested. Only after the whole gate is green does a promote job copy the manifest under `latest`, `sha-<commit>` and a SemVer tag, then re-check the digest. Path-based change detection is fail-safe: an unknown path runs everything. Browser tests run on five parallel shards, and a unit test proves every suite lands in exactly one shard. Worker versions are reserved through the Git refs API, which doubles as a lock between concurrent runs. ([workflow](.github/workflows/verify.yml), [ADR 0040](docs/adr/0040-ci-construire-une-fois-promouvoir.md))

### Zero-configuration first start

`docker compose up` needs no `.env`. A one-shot container generates the database password, and the app generates its master key, both into a volume outside the database and its backups. Secrets such as Discord credentials are encrypted with AES-GCM, and passwords are hashed with argon2id. The installation code only appears in the server logs, so whoever controls the host claims the instance. The public URL and HTTPS are inferred from the request, including behind chained reverse proxies. ([ADR 0013](docs/adr/0013-demarrage-sans-configuration.md), [ADR 0016](docs/adr/0016-https-derriere-plusieurs-mandataires.md))

| People directory | Guided setup |
| --- | --- |
| ![People directory with voice reference quality](.github/assets/people.png) | ![Setup wizard](.github/assets/setup-wizard.png) |

## How it was built

I specified, architected and reviewed Snitch. The implementation was written with AI coding agents working from specs, tickets and Architecture Decision Records. The process is visible in the repository:

- **68 ADRs** in [`docs/adr/`](docs/adr/) record each significant decision, with the alternatives that were rejected.
- **Phase-by-phase specs** in [`docs/specs/`](docs/specs/), each closed with a written report of what was done, what remains and what deviated from the plan.
- **One stacked pull request per ticket**: over 100 merged pull requests, each behind the CI gate above.
- **A domain glossary** ([`GLOSSARY.md`](GLOSSARY.md)) that keeps the vocabulary (clip, local speaker, Person, attribution) consistent in code, UI and docs.

## Status and known limits

Snitch is deployed on my own NAS and tested there regularly. Phases 0 to 6 of the [roadmap](ROADMAP.md) are implemented: installation and access, ingestion, job queue and worker, transcription, semantic search, voices, and corrections.

- **No published quality numbers yet.** Phase 7 will measure transcription, speaker identification and search quality on a representative sample of 200 to 500 clips. It will also measure throughput and recovery, and produce a go/no-go report before processing a full library.
- **The worker targets NVIDIA GPUs.** CPU mode exists but is slow and unmeasured. The worker image is about 12 GB.
- **Published images are `linux/amd64` only.** ARM users build from source, as in the quick start.
- **Detailed documentation, specs and ADRs are in French.** The UI defaults to English.

## License

[MIT](LICENSE)
