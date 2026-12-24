# Développement et vérifications

Go 1.27.3, Node 24.21.0/npm, Python 3.12.15 et Docker Compose v2. Installer `npm --prefix web ci`, créer `.venv` puis `.venv/bin/pip install -r contracts/generators/requirements.lock`. Installer Chromium avec `cd web && npx playwright install chromium` (Linux : `--with-deps`). Les suites `mobile-*.spec.ts` tournent dans Chromium (Android) et, s'il est installé (`npx playwright install webkit`), dans WebKit (iPhone).

```sh
npm --prefix web run lint
npm --prefix web run build
(cd app && go vet ./...)
SNITCH_E2E=1 bash scripts/test.sh                      # Go + 5 lots navigateur en parallèle (comme la CI)
SNITCH_E2E=1 SNITCH_E2E_SHARD=2/5 bash scripts/test.sh ./internal/httpapi -run 'TestFoundation/browser'   # une part des parcours (la CI en lance 5 en parallèle)
.venv/bin/python scripts/check_generated.py
.venv/bin/python scripts/check_compose.py
.venv/bin/python scripts/check_error_codes.py   # chaque code d'erreur du serveur a son texte en anglais et en français
(cd scripts && ../.venv/bin/python -m unittest test_reserve_worker_version test_ci_metrics test_verify_workflow)
docker build -f deploy/docker/app.Dockerfile -t snitch-smoke:local .
docker build -f deploy/docker/worker.Dockerfile -t snitch-worker:local .
docker run --rm snitch-worker:local python -m pip check   # image unique du worker, sans GPU requis pour la construire (~9 Go)
python3 scripts/smoke_compose.py snitch-smoke:local
```

`test -z "$(gofmt -l app)"` vérifie le format Go. Le script lance `go test -race -tags integration ./... -count=1` avec le socket du contexte Docker actif. Les tests utilisent PostgreSQL/pgvector réel via Testcontainers et des données synthétiques ; les parcours navigateur utilisent la vraie API avec Discord simulé, sans compte externe. Le Scan de toute la Racine existe (`docs/video-root.md`), mais les tests ne le lancent que sur des dossiers synthétiques temporaires : jamais sur la vraie bibliothèque, ni spontanément. Ne pas lancer simultanément gros builds et tests sur une VM de 2 Go.

Construire le frontend avec `npm --prefix web run build` avant les tests navigateur : le serveur Go embarque `app/ui/dist` à la compilation et `scripts/test.sh` ne reconstruit pas ces fichiers. Sinon les tests peuvent exercer une ancienne version de la SPA. Le test complet lance les tests Go et cinq lots navigateur en parallèle, avec la même répartition pondérée que la CI. Chaque lot utilise sa propre base Testcontainers ; ses lignes portent un préfixe et tout échec rend le résultat global négatif. `SNITCH_E2E_JOBS=2` réduit le nombre de lots sur une machine moins puissante (six bases peuvent tourner simultanément avec la valeur par défaut). Les invocations ciblées avec des arguments et `SNITCH_E2E_SHARD` gardent leur comportement.

Le frontend a un point d’entrée Vite (`web/index.html`) et l’interface vit sous `web/src/app/`, avec Tailwind et les jetons de design (voir l’[ADR 0014](adr/0014-refonte-du-front.md)). Le parcours `setup-wizard.spec.ts` installe l'instance par l'assistant lui-même (code, compte, étapes facultatives, reprise par le bandeau) ; les autres suites créent l'Administrateur par l'API. Les parcours navigateur installent l'instance et ouvrent les sessions par l'API puis testent les écrans, avec un contrôle d'accessibilité axe. Pour une instance d'essai à la main (parallèle aux autres), `docker compose -p snitch-<nom>` avec des ports hôte libres, puis `SNITCH_TEST_URL` pour Playwright.

Le contrat source `contracts/openapi.yaml` génère Go/TypeScript/Python et sqlc avec `bash scripts/generate.sh`. `check_generated.py` compare les octets avant/après. Le build Vite remplace `app/ui/dist` ; préserver son fichier suivi `.gitkeep` avant commit. Les sorties compilées restent ignorées.

Le smoke Compose crée trois projets et volumes uniques puis les supprime, même en échec. Il démarre sans `POSTGRES_PASSWORD` ni `MASTER_KEY` (le fichier `.env` local est ignoré) et vérifie que la clé maître est générée, conservée après un second démarrage, illisible par le service de base, exportable, absente d’un dump de la base et des journaux, puis que sa suppression laisse l’application démarrer en listant les secrets à ressaisir (et que les ressaisir fonctionne) ; il vérifie aussi que le mot de passe est produit, imposé par la base, conservé après un second démarrage et jamais publié ni journalisé, puis qu’un mot de passe explicite contenant des caractères réservés est respecté, redémarre sans perte et survit au retrait de la variable. Il teste aussi l’installation via HTTP, SPA embarquée, absence de modèles, disponibilité sans embed, persistance après redémarrage, SIGTERM et blocage de l’API si migrate échoue. Les logs et identifiants temporaires ne sont jamais imprimés. Un troisième argument écrit les mesures locales sans secrets : `python3 scripts/smoke_compose.py snitch-smoke:local /tmp/footprint.json`.

La CI ajoute aux contrôles de source les builds app/worker avant de permettre la publication. Les dépendances sont verrouillées, les notices complètes sont embarquées ; voir `deploy/NOTICES.md`. La reproductibilité des artefacts générés est distincte de celle des octets d’images, non garantie.

`test_verify_workflow` lit le YAML réel : régression application seule / Worker seul, états des dépendances, annulation du run, digest absent, interdiction des publications PR et événements autorisés. Il exécute le code Python réel de `check` pour les 16 384 combinaisons succès/ignoré/échec/annulé de ses sept dépendances, ainsi que le script bash de `changes` pour chaque type d'événement. Son interpréteur limité des conditions modélise le `success()` implicite et les ancêtres ignorés ; la validation sur GitHub Actions reste nécessaire pour l'ordonnancement réel.
