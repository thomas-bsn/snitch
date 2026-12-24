import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Modal } from "../../components/Modal";
import { useI18n } from "../../i18n";
import { formatTimecode } from "../../library/clipFormat";
import { JobLogsPanel } from "../../library/JobLogs";
import { useSession } from "../../session";
import { ClipThumbnail } from "./ClipThumbnail";
import { Diagnosis, IdentificationBadge, useKnownText } from "./Diagnosis";
import {
  currentSteps,
  lastActivity,
  retryable,
  STEPS,
  unknownSteps,
  type Row,
  type Run,
  type State,
  type Step,
  type Task,
} from "./model";
import { Ago, StateMark, useClipName, useTaskName } from "./QueueRow";
import { StepTimeline } from "./StepTimeline";
import { fetchWorkers } from "./workers";

type Corrections = components["schemas"]["CorrectionsToReplace"];
type Event = components["schemas"]["AnalysisStepEvent"];

/** Technical tasks this interface knows; any other one is an alert, never silently dropped. */
const knownTask = /^(transcription|voice)\./;

/** What a job went through: its Worker at a glance, its events and its log lines on demand. */
function JobJournal({
  jobId,
  version,
  name,
  workers,
}: {
  jobId: number;
  /** Changes when the job does, so its events are read again. */
  version: string;
  name: string;
  workers: Map<string, string>;
}) {
  const { t } = useI18n();
  const [events, setEvents] = useState<Event[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let current = true;
    void api
      .GET("/api/admin/jobs/{id}/history", { params: { path: { id: jobId } } })
      .then((r) => {
        if (current && r.data) setEvents(r.data.items);
      })
      // The events already read stay: the next change of the job reads them again.
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [jobId, version]);
  const named = events.map((event) => ({
    ...event,
    worker_name: workers.get(event.actor_id),
  }));
  const last = named.filter((event) => event.actor === "worker").at(-1);
  return (
    <div>
      {last && (
        <p data-worker className="m-0 text-xs text-mute">
          {t("queue.timeline.worker", {
            name: last.worker_name ?? last.actor_id,
          })}
        </p>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="min-h-11 text-left text-xs font-medium text-accent-ink underline-offset-2 hover:underline md:min-h-8"
      >
        <span aria-hidden="true">{open ? "▾" : "▸"}</span>{" "}
        {t("queue.panel.journal", { step: name })}
      </button>
      {open && (
        <>
          <StepTimeline step={name} events={named} />
          <JobLogsPanel jobId={jobId} />
        </>
      )}
    </div>
  );
}

/** A step status as a state of the queue, for its symbol; a step without effect has none. */
const stepState = (status: Step["status"]): State | undefined =>
  status === "not_applicable" || status === "not_yet_supported"
    ? undefined
    : status;

function StepItem({
  step,
  current,
  now,
  workers,
}: {
  step: Step;
  current: boolean;
  now: number;
  workers: Map<string, string>;
}) {
  const { t } = useI18n();
  const known = useKnownText();
  const state = stepState(step.status);
  const name = t(`clip.analysis.step.${step.step}`);
  const status = t(`clip.analysis.status.${step.status}`);
  const facts = [
    // The words of a finished, running or diagnosed step add nothing to its state.
    step.status !== "done" &&
      step.status !== "running" &&
      !step.failure_code &&
      known(`clip.analysis.reason.${step.reason}`),
    step.attempt > 1 && t("queue.attempt", { n: step.attempt }),
    step.started_at &&
      (step.finished_at || step.status === "running") &&
      t("queue.panel.duration", {
        time: formatTimecode(
          ((step.finished_at ? Date.parse(step.finished_at) : now) -
            Date.parse(step.started_at)) /
            1000,
        ),
      }),
  ].filter(Boolean);
  return (
    <li
      data-step={step.step}
      aria-current={current ? "step" : undefined}
      className="border-b border-line py-2.5 last:border-0"
    >
      <p className="m-0 flex items-center justify-between gap-3 text-sm">
        <span className={state ? "font-medium" : "text-mute"}>{name}</span>
        {state ? (
          <StateMark state={state}>{status}</StateMark>
        ) : (
          <span className="text-mute">{status}</span>
        )}
      </p>
      {facts.length > 0 && (
        <p className="m-0 mt-0.5 text-xs text-mute">{facts.join(" · ")}</p>
      )}
      <Diagnosis
        code={step.failure_code}
        action={step.recommended_action}
        failed={step.status === "failed"}
      />
      {step.job_id !== null && (
        <JobJournal
          jobId={step.job_id}
          version={step.updated_at}
          name={name}
          workers={workers}
        />
      )}
    </li>
  );
}

/** Where the original video lives in the indexed storage; each source is named, none is "main". */
function Locations({ locations }: { locations: Run["locations"] }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState<string>();
  const copy = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(path);
    } catch {
      setCopied(undefined);
    }
  };
  return (
    <section data-locations aria-label={t("queue.location.title")}>
      <h3 className="m-0 text-sm font-semibold">{t("queue.location.title")}</h3>
      {locations.length === 0 ? (
        <p data-location-unavailable className="m-0 mt-1 text-xs text-mute">
          {t("queue.location.unavailable")}
        </p>
      ) : (
        <ul className="m-0 mt-1 flex list-none flex-col gap-2 p-0 text-xs">
          {locations.map((loc, i) => (
            <li key={`${loc.source}:${loc.path ?? i}`} data-location>
              <p className="m-0 text-mute">{loc.source}</p>
              {loc.path ? (
                <>
                  <p data-location-path className="m-0 break-all">
                    {loc.path}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copy(loc.path!)}
                    className="min-h-11 font-medium text-accent-ink underline-offset-2 hover:underline md:min-h-8"
                  >
                    {copied === loc.path
                      ? t("queue.location.copied")
                      : t("queue.location.copy")}
                  </button>
                </>
              ) : (
                <p className="m-0">{t("queue.location.private")}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Everything about one clip of the queue, on demand: what it is at, why, what to do, and the
 * record of each step. It follows the clip, not the section it was opened from.
 */
export function ClipPanel({
  row,
  gone,
  now,
  onClose,
  onChanged,
  onPlan,
}: {
  row: Row;
  /** The clip has left the queue: this is what was last known of it. */
  gone: boolean;
  now: number;
  onClose: () => void;
  onChanged: () => void;
  onPlan: (clipId: number) => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const taskName = useTaskName();
  const name = useClipName()(row);
  const { state: loaded } = useLoaded(fetchWorkers);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [warning, setWarning] = useState<{
    task: Task;
    corrections: Corrections;
  }>();
  const workers = new Map(
    loaded.status === "ready"
      ? loaded.value.map((worker) => [String(worker.id), worker.name])
      : [],
  );
  const { run, tasks, clipId } = row;
  const header = mutation(session?.csrf_token);
  const steps = STEPS.flatMap(
    (name) => run?.steps.filter((s) => s.step === name) ?? [],
  );
  const current = currentSteps(row);
  const toRetry =
    run && (run.status === "active" || run.status === "failed")
      ? steps.filter(retryable)
      : [];

  const act = useCallback(
    async (request: () => Promise<{ error?: unknown }>) => {
      setBusy(true);
      setFailure(undefined);
      try {
        const result = await request();
        if (result.error) setFailure(errorCode(result.error) ?? "unknown");
        else onChanged();
      } catch {
        setFailure("unavailable");
      } finally {
        setBusy(false);
      }
    },
    [onChanged],
  );

  const retryTask = (task: Task, confirm = false) =>
    act(async () => {
      const result = await api.POST("/api/admin/jobs/{id}/retry", {
        params: {
          path: { id: task.id },
          header,
          query: { confirm_replace_corrections: confirm || undefined },
        },
      });
      const refusal = result.error as
        | { error?: string; corrections?: Corrections }
        | undefined;
      if (
        refusal?.error === "corrections_would_be_replaced" &&
        refusal.corrections
      ) {
        setWarning({ task, corrections: refusal.corrections });
        return {};
      }
      setWarning(undefined);
      return result;
    });

  return (
    <Modal
      variant="side"
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={name}
      closeLabel={t("queue.panel.close")}
    >
      <div data-clip-panel={clipId} className="flex flex-col gap-4">
        <ConfirmDialog
          open={!!warning}
          onOpenChange={(open) => {
            if (!open) setWarning(undefined);
          }}
          title={t("queue.confirmTitle")}
          cancelLabel={t("queue.cancel")}
          confirmLabel={t("queue.confirm")}
          busy={busy}
          onConfirm={() => warning && void retryTask(warning.task, true)}
        >
          {warning && (
            <p>
              {t("queue.confirmBody", {
                texts: warning.corrections.text_segments,
                speakers: warning.corrections.speaker_segments,
                authors: warning.corrections.authors.join(", "),
              })}
            </p>
          )}
        </ConfirmDialog>
        <ClipThumbnail key={clipId} clipId={clipId} full />
        <div>
          <p
            role="status"
            className="m-0 flex flex-wrap items-center gap-x-2 text-sm"
          >
            <StateMark state={row.state} />
          </p>
          <p className="m-0 mt-1 text-sm text-mute">
            {t("queue.clipNumber", { id: clipId })}
            {run && (
              <>
                {" · "}
                {t(`queue.scope.${run.scope}`)}
                {" · "}
                <span data-run-status>{t(`queue.run.${run.status}`)}</span>
              </>
            )}
          </p>
          <p className="m-0 text-sm text-mute">
            {t("queue.panel.lastActivity")}{" "}
            <Ago at={lastActivity(row)} now={now} />
          </p>
          {run && <IdentificationBadge run={run} />}
        </div>
        {gone && <StatusNotice>{t("queue.panel.gone")}</StatusNotice>}
        {run?.status === "cancelled" && (
          <p data-cancelled className="m-0 rounded-lg bg-side p-3 text-sm">
            {t("queue.panel.cancelled")}
          </p>
        )}
        {unknownSteps(run).map((step) => (
          <p
            key={step.step}
            role="alert"
            className="m-0 rounded-lg bg-warn-bg p-3 text-sm break-words text-warn-fg"
          >
            {t("queue.unknownStep", { step: step.step })}
          </p>
        ))}
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
        <div className="flex flex-wrap gap-2">
          {!gone &&
            toRetry.map((step) => (
              <button
                key={step.step}
                type="button"
                disabled={busy}
                onClick={() =>
                  void act(() =>
                    api.POST(
                      "/api/admin/clips/{id}/analysis/steps/{step}/retry",
                      {
                        params: {
                          path: { id: clipId, step: step.step },
                          header,
                        },
                      },
                    ),
                  )
                }
                className={buttonClass("primary")}
              >
                {t("clip.analysis.retry", {
                  step: t(`clip.analysis.step.${step.step}`),
                })}
              </button>
            ))}
          {run?.status === "completed" && run.pending_voices > 0 && (
            <Link
              to={`/people/verification?clip=${clipId}`}
              data-review-link
              className={buttonClass("primary")}
            >
              {t("queue.panel.reviewVoices")}
            </Link>
          )}
          {run?.status === "cancelled" && (
            <button
              type="button"
              onClick={() => onPlan(clipId)}
              className={buttonClass("primary")}
            >
              {t("queue.panel.planAgain")}
            </button>
          )}
          <Link
            to={`/clips/${clipId}`}
            className={buttonClass(
              run?.status === "active" && row.state === "human"
                ? "primary"
                : "secondary",
            )}
          >
            {run?.status === "active" && row.state === "human"
              ? t("queue.panel.decide")
              : t("queue.panel.openClip")}
          </Link>
          {run?.status === "active" && !gone && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void act(() =>
                  api.POST("/api/admin/clips/{id}/analysis/cancel", {
                    params: { path: { id: clipId }, header },
                  }),
                )
              }
              className={buttonClass()}
            >
              {t("clip.analysis.cancel")}
            </button>
          )}
        </div>
        {run && (
          <ol
            aria-label={t("queue.panel.steps", { clip: name })}
            className="m-0 flex list-none flex-col border-y border-line p-0"
          >
            {steps.map((step) => (
              <StepItem
                key={step.step}
                step={step}
                current={current.includes(step)}
                now={now}
                workers={workers}
              />
            ))}
          </ol>
        )}
        {tasks.length > 0 && (
          <section aria-label={t("queue.panel.tasks")}>
            <h3 className="m-0 text-sm font-semibold">
              {t("queue.panel.tasks")}
            </h3>
            <ul className="m-0 mt-1 list-none p-0">
              {tasks.map((task) => {
                const unknown = !knownTask.test(task.step);
                const failed = ["dead", "failed", "retry_wait"].includes(
                  task.status,
                );
                return (
                  <li
                    key={task.id}
                    data-task-card={task.id}
                    className="border-b border-line py-2.5 last:border-0"
                  >
                    <p className="m-0 flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">{taskName(task.step)}</span>
                      <span>{t(`queue.status.${task.status}`)}</span>
                    </p>
                    <p className="m-0 text-xs break-all text-mute">
                      {task.step}
                    </p>
                    {(unknown || ["dead", "failed"].includes(task.status)) && (
                      <p
                        role="alert"
                        className="m-0 mt-2 rounded-lg bg-warn-bg p-2 text-xs break-words text-warn-fg"
                      >
                        {unknown
                          ? t("queue.panel.taskUnknown", { step: task.step })
                          : t("queue.panel.taskNotFollowed")}
                      </p>
                    )}
                    {(failed || task.failure_code) && (
                      <Diagnosis
                        code={task.failure_code}
                        action={task.recommended_action}
                        failed={failed}
                      />
                    )}
                    <JobJournal
                      jobId={task.id}
                      version={task.updated_at}
                      name={taskName(task.step)}
                      workers={workers}
                    />
                    {!gone && (
                      <div className="flex flex-wrap gap-2">
                        {task.status === "dead" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void retryTask(task)}
                            className={buttonClass()}
                          >
                            {t("queue.retry")}
                          </button>
                        )}
                        {["pending", "retry_wait", "leased"].includes(
                          task.status,
                        ) && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void act(() =>
                                api.DELETE("/api/admin/jobs/{id}", {
                                  params: { path: { id: task.id }, header },
                                }),
                              )
                            }
                            className={buttonClass()}
                          >
                            {t("queue.cancel")}
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {run && <Locations locations={run.locations} />}
      </div>
    </Modal>
  );
}
