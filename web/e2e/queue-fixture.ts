import type { BrowserContext, Page } from "@playwright/test";
import type { components } from "../src/api.gen";

// A synthetic Task Queue served in place of the real one: every state at once, without a Worker.

export type Queue = components["schemas"]["AnalysisQueue"];
type Run = components["schemas"]["AnalysisQueueRun"];
type Step = Run["steps"][number];
type Task = components["schemas"]["AnalysisQueueTask"];

const ORDER = [
  "preparation",
  "transcription",
  "indexing",
  "diarization",
  "fingerprints",
  "matching",
] as const;

const REASONS: Partial<Record<Step["status"], string>> = {
  done: "completed",
  running: "running",
  waiting: "awaiting_previous_step",
  retry: "retry_scheduled",
  failed: "job_dead",
  blocked: "upstream_failed",
  not_applicable: "outside_scope",
};

const minutesAgo = (n: number) =>
  new Date(Date.now() - n * 60_000).toISOString();

export function step(
  name: string,
  status: Step["status"],
  extra: Partial<Step> = {},
): Step {
  const started = status === "waiting" ? null : minutesAgo(3);
  return {
    step: name as Step["step"],
    status,
    reason: REASONS[status] ?? "completed",
    job_id: null,
    attempt: 1,
    input_version: null,
    profile: null,
    forced: false,
    started_at: started,
    finished_at:
      status === "done" || status === "failed" ? minutesAgo(1) : null,
    updated_at: minutesAgo(1),
    ...extra,
  };
}

/** The six steps, from their statuses in order; the last one given repeats to the end. */
export const steps = (
  ...states: (Step["status"] | [Step["status"], Partial<Step>])[]
) =>
  ORDER.map((name, i) => {
    const state = states[Math.min(i, states.length - 1)];
    return Array.isArray(state) ? step(name, ...state) : step(name, state);
  });

export function run(
  id: number,
  status: Run["status"],
  list: Step[],
  extra: Partial<Run> = {},
): Run {
  return {
    id,
    clip_id: id,
    clip_name: `simulated-${id}.mp4`,
    scope: "full",
    status,
    started_by: null,
    created_at: minutesAgo(60 - (id % 50)),
    updated_at: minutesAgo(1),
    finished_at: status === "active" ? null : minutesAgo(1),
    mode: "missing",
    forced_steps: [],
    confirmed_replace_corrections: false,
    confirmed_replace_validations: false,
    confirmed_stake_at: null,
    pending_voices: 0,
    locations: [
      { source: "Videos", path: `/videos/Valorant/simulated-${id}.mp4` },
    ],
    steps: list,
    ...extra,
  };
}

export const task = (
  id: number,
  clip: number,
  extra: Partial<Task> = {},
): Task => ({
  id,
  clip_id: clip,
  clip_name: `loose-task-${clip}.mp4`,
  step: "transcription.audio.2",
  input_version: "v1",
  status: "pending",
  priority: 0,
  attempts: 0,
  max_attempts: 3,
  lease_owner: null,
  lease_expires_at: null,
  next_attempt_at: minutesAgo(1),
  last_error: "",
  created_at: minutesAgo(5),
  updated_at: minutesAgo(5),
  cycle: 1,
  ...extra,
});

/** 26 clips over every state of the queue: 3 running, 14 waiting, 3 in error, 3 to decide, 3 done. */
export function everyState(): Queue {
  const waitingWorker: [Step["status"], Partial<Step>] = [
    "waiting",
    {
      reason: "awaiting_compatible_worker",
      recommended_action: "start_worker",
    },
  ];
  const at = (id: number, folder: string, name: string): Partial<Run> => ({
    clip_name: name,
    locations: [
      { source: "Videos", path: `/videos/${folder}/simulated-${id}.mp4` },
    ],
  });
  return {
    summary: {
      running_tasks: 3,
      waiting_clips: 13,
      max_concurrency: 3,
      paused: false,
    },
    active: [
      run(
        8001,
        "active",
        steps("done", ["running", { job_id: 501 }], "waiting"),
        at(8001, "Valorant", "Clutch 1v4 sur Haven"),
      ),
      run(
        8002,
        "active",
        steps(
          "done",
          "done",
          "running",
          ["running", { job_id: 502 }],
          "waiting",
        ),
        at(
          8002,
          "Rocket League",
          "Prolongation interminable, avec un titre bien trop long pour tenir sur une seule ligne",
        ),
      ),
      run(
        8003,
        "active",
        steps("running", "waiting"),
        at(8003, "Minecraft", "Le creeper derrière toi"),
      ),
      ...Array.from({ length: 12 }, (_, i) =>
        run(
          8010 + i,
          "active",
          steps("done", waitingWorker, "waiting"),
          at(8010 + i, "Racine", `Session du soir, partie ${i + 1}`),
        ),
      ),
      run(
        8030,
        "active",
        steps(
          "done",
          ["blocked", { reason: "publication_unavailable" }],
          "waiting",
        ),
        at(8030, "Valorant", "Ace au pistolet"),
      ),
      run(
        8040,
        "failed",
        steps(
          "done",
          "done",
          "done",
          [
            "failed",
            {
              job_id: 503,
              failure_code: "gpu_out_of_memory",
              recommended_action: "check_gpu",
              attempt: 3,
            },
          ],
          "blocked",
        ),
        at(8040, "Rocket League", "Triple but en or"),
      ),
      run(
        8041,
        "failed",
        steps(
          "done",
          [
            "failed",
            {
              job_id: 504,
              failure_code: "invalid_input",
              recommended_action: "check_clip_media",
            },
          ],
          "blocked",
        ),
        at(8041, "Minecraft", "Fichier abîmé"),
      ),
      run(
        8042,
        "cancelled",
        steps("done", ["blocked", { reason: "run_cancelled" }]),
        at(8042, "Valorant", "Analyse annulée"),
      ),
      run(
        8050,
        "active",
        steps(
          ["blocked", { reason: "audio_track_selection_required" }],
          "waiting",
        ),
        at(8050, "Valorant", "Deux pistes audio"),
      ),
    ],
    awaiting_review: [
      run(8051, "completed", steps("done"), {
        ...at(8051, "Entre amis", "Fou rire au salon"),
        pending_voices: 2,
      }),
      run(8052, "completed", steps("done"), {
        ...at(8052, "Entre amis", "Le débat du siècle"),
        pending_voices: 1,
      }),
    ],
    completed: [
      run(
        8060,
        "completed",
        steps("done"),
        at(8060, "Valorant", "Eco round gagné"),
      ),
      run(
        8061,
        "completed",
        steps("done"),
        at(8061, "Minecraft", "Première nuit"),
      ),
      run(
        8062,
        "completed",
        steps("done", "done", "done", "not_applicable"),
        at(8062, "Minecraft", "Sans voix"),
      ),
    ],
    tasks: [task(601, 8070, { clip_name: "Transcription seule" })],
  };
}

/** Serves the queue held in `held`: the stream is refused, so the page reads it by polling. */
export async function serveQueue(
  context: BrowserContext,
  held: { queue: Queue },
) {
  await context.route("**/api/admin/analysis/queue/events*", (route) =>
    route.abort(),
  );
  await context.route(/\/api\/admin\/analysis\/queue$/, (route) =>
    route.fulfill({ json: held.queue }),
  );
}

/** Serves a live stream in place of the real one: `push` sends the next whole state to the page. */
export async function liveQueue(context: BrowserContext, first: Queue) {
  await context.addInitScript((initial) => {
    const Native = window.EventSource;
    let seq = 0;
    let source: EventTarget | undefined;
    const send = (snapshot: unknown) =>
      source?.dispatchEvent(
        new MessageEvent("snapshot", {
          data: JSON.stringify({ seq: ++seq, snapshot }),
        }),
      );
    Object.assign(window, { __pushQueue: send });
    window.EventSource = function (url: string) {
      if (!url.startsWith("/api/admin/analysis/queue/")) return new Native(url);
      source = Object.assign(new EventTarget(), { close: () => undefined });
      setTimeout(() => send(initial));
      return source;
    } as unknown as typeof EventSource;
  }, first);
  return (page: Page, queue: Queue) =>
    page.evaluate(
      (next) =>
        (
          window as unknown as { __pushQueue: (q: unknown) => void }
        ).__pushQueue(next),
      queue,
    );
}
