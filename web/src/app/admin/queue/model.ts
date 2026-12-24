import type { components } from "../../../api.gen";

export type Queue = components["schemas"]["AnalysisQueue"];
export type Run = components["schemas"]["AnalysisQueueRun"];
export type Task = components["schemas"]["AnalysisQueueTask"];
export type Step = Run["steps"][number];

/** The steps of an analysis, in the order they advance. */
export const STEPS: Step["step"][] = [
  "preparation",
  "transcription",
  "indexing",
  "diarization",
  "fingerprints",
  "matching",
];

/** The sections of the queue that list clips; the history is read apart, page by page. */
export const TABS = ["running", "waiting", "errors", "review", "done"] as const;
export type Tab = (typeof TABS)[number];

/** What a clip is doing in the queue, the most pressing first: a clip has one state only. */
const STATES = [
  "failed",
  "human",
  "running",
  "blocked",
  "retry",
  "waiting",
  "cancelled",
  "done",
] as const;
export type State = (typeof STATES)[number];

export const TAB_OF: Record<State, Tab> = {
  failed: "errors",
  cancelled: "errors",
  human: "review",
  running: "running",
  blocked: "waiting",
  retry: "waiting",
  waiting: "waiting",
  done: "done",
};

/** Reasons that wait for a choice only a person can make. */
const HUMAN_REASONS = new Set([
  "audio_track_selection_required",
  "audio_confirmation_required",
  "audio_publication_changed",
  "diagnostic_ambiguous",
  "diagnostic_no_speech",
]);

/** A failed step, or an audio plan held by a failed examination or comparison, can be retried. */
export const retryable = (step: { status: string; reason: string }) =>
  step.status === "failed" ||
  (step.status === "blocked" &&
    (step.reason === "diagnostic_failed" ||
      step.reason === "audio_dedup_failed"));

/** Blocked by itself, and not merely held by a previous step or by the cancellation. */
const blockedItself = (step: Step) =>
  step.status === "blocked" &&
  step.reason !== "upstream_failed" &&
  step.reason !== "run_cancelled";

const stepIs: Partial<Record<State, (step: Step) => boolean>> = {
  failed: retryable,
  human: (step) => step.status === "blocked" && HUMAN_REASONS.has(step.reason),
  running: (step) => step.status === "running",
  blocked: blockedItself,
  retry: (step) => step.status === "retry",
  waiting: (step) => step.status === "waiting",
};

function runState(run: Run, awaitingReview: boolean): State {
  if (awaitingReview) return "human";
  if (run.status === "completed") return "done";
  if (run.status !== "active") return run.status;
  return (
    STATES.find((state) => run.steps.some((s) => stepIs[state]?.(s))) ??
    "waiting"
  );
}

const TASK_STATE: Record<Task["status"], State> = {
  pending: "waiting",
  leased: "running",
  retry_wait: "retry",
  dead: "failed",
  failed: "failed",
  cancelled: "cancelled",
  done: "done",
};

/** One clip of the queue: its analysis, the technical tasks no analysis follows, or both. */
export type Row = {
  clipId: number;
  /** Empty when the server gives none: see useClipName. */
  name: string;
  run?: Run;
  tasks: Task[];
  state: State;
};

/** One row per clip, in the order of the server, whatever mix of analysis and tasks it has. */
export function rowsOf(queue: Queue): Row[] {
  const rows = new Map<number, Row>();
  const addRun = (run: Run, awaitingReview = false) =>
    rows.set(run.clip_id, {
      clipId: run.clip_id,
      name: run.clip_name,
      run,
      tasks: [],
      state: runState(run, awaitingReview),
    });
  queue.active.forEach((run) => addRun(run));
  queue.awaiting_review.forEach((run) => addRun(run, true));
  queue.completed.forEach((run) => addRun(run));
  for (const task of queue.tasks) {
    const state = TASK_STATE[task.status];
    const row = rows.get(task.clip_id);
    if (!row)
      rows.set(task.clip_id, {
        clipId: task.clip_id,
        name: task.clip_name,
        tasks: [task],
        state,
      });
    else {
      row.tasks.push(task);
      // A task no analysis follows never hides a decision that is waiting: the row says it failed.
      if (
        row.state !== "human" &&
        STATES.indexOf(state) < STATES.indexOf(row.state)
      )
        row.state = state;
    }
  }
  return [...rows.values()];
}

/** The rows of a section: first come first shown, except the errors, the newest first. */
export function rowsIn(rows: Row[], tab: Tab): Row[] {
  const list = rows.filter((row) => TAB_OF[row.state] === tab);
  return tab === "errors" ? list.reverse() : list;
}

/** The steps that explain the state of the row: every running one, else the first concerned. */
export function currentSteps({ run, state }: Row): Step[] {
  if (!run) return [];
  const found = STEPS.flatMap((name) =>
    run.steps.filter((s) => s.step === name && stepIs[state]?.(s)),
  );
  return state === "running" ? found : found.slice(0, 1);
}

/** What a row in the errors or to review does not say with its state: what still runs, what else failed. */
export function besides({ run, tasks, state }: Row) {
  const stuck = TAB_OF[state] === "errors" || TAB_OF[state] === "review";
  return {
    runningSteps: stuck
      ? STEPS.filter((name) =>
          run?.steps.some((s) => s.step === name && s.status === "running"),
        )
      : [],
    runningTasks: stuck ? tasks.filter((task) => task.status === "leased") : [],
    failedTasks:
      state === "human"
        ? tasks.filter((task) => TASK_STATE[task.status] === "failed")
        : [],
  };
}

/** How long the current step has run, else how long the analysis took or has been there; nothing when the server's dates do not tell. */
export function durationOf(
  row: Row,
  now: number,
): { of: "step" | "total"; seconds: number } | undefined {
  const { run, state } = row;
  if (state === "running") {
    const starts = currentSteps(row).flatMap((s) => s.started_at ?? []);
    if (starts.length === 0) return undefined;
    const first = Math.min(...starts.map((at) => Date.parse(at)));
    return { of: "step", seconds: (now - first) / 1000 };
  }
  if (!run) return undefined;
  const end = run.finished_at
    ? Date.parse(run.finished_at)
    : run.status === "active"
      ? now
      : undefined;
  return end === undefined
    ? undefined
    : { of: "total", seconds: (end - Date.parse(run.created_at)) / 1000 };
}

/** Changes when an analysis finishes, or when the outcome of a finished one does. */
export const finishedKey = (queue: Queue) =>
  [
    ...queue.active.filter((run) => run.status !== "active"),
    ...queue.awaiting_review,
    ...queue.completed,
  ]
    .map((run) => `${run.id} ${run.status} ${run.pending_voices}`)
    .join();

export const unknownSteps = (run?: Run) =>
  run?.steps.filter((s) => !STEPS.includes(s.step)) ?? [];

/** The last time anything moved on the clip, in milliseconds. */
export const lastActivity = ({ run, tasks }: Row) =>
  Math.max(
    ...[...(run ? [run, ...run.steps] : []), ...tasks].map((item) =>
      Date.parse(item.updated_at),
    ),
  );

/** The folder that holds the video, "private" when it is not told, nothing when unknown. */
export function folderOf(run?: Run): { name?: string; private?: boolean } {
  const location = run?.locations[0];
  if (!location) return {};
  if (!location.path) return { private: true };
  return { name: location.path.split(/[\\/]/).at(-2) || location.source };
}
