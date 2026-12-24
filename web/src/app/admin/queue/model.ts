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
      name: run.clip_name || `Clip #${run.clip_id}`,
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
        name: task.clip_name || `Clip #${task.clip_id}`,
        tasks: [task],
        state,
      });
    else {
      row.tasks.push(task);
      if (STATES.indexOf(state) < STATES.indexOf(row.state)) row.state = state;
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
