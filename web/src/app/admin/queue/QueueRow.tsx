import {
  ArrowRight,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleOff,
  Clock,
  LoaderCircle,
  OctagonAlert,
  RotateCcw,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { memo } from "react";
import { useI18n } from "../../i18n";
import { formatTimecode } from "../../library/clipFormat";
import { ClipThumbnail } from "./ClipThumbnail";
import { useKnownText } from "./Diagnosis";
import {
  besides,
  currentSteps,
  durationOf,
  folderOf,
  lastActivity,
  STEPS,
  unknownSteps,
  type Row,
  type Run,
  type State,
  type Tab,
} from "./model";

const marks: Record<State, { icon: LucideIcon; tone: string }> = {
  running: { icon: LoaderCircle, tone: "text-accent-ink" },
  waiting: { icon: Clock, tone: "text-mute" },
  retry: { icon: RotateCcw, tone: "text-warn-fg" },
  blocked: { icon: CircleDashed, tone: "text-warn-fg" },
  human: { icon: UserCheck, tone: "text-accent-ink" },
  failed: { icon: OctagonAlert, tone: "text-bad-fg" },
  cancelled: { icon: CircleOff, tone: "text-mute" },
  done: { icon: CircleCheck, tone: "text-ok-fg" },
};

/** A state: always its words and a symbol, never the color alone. */
export function StateMark({
  state,
  children,
}: {
  state: State;
  /** Replaces the name of the state. */
  children?: string;
}) {
  const { t } = useI18n();
  const { icon: Icon, tone } = marks[state];
  return (
    <span
      data-state={state}
      className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-medium ${tone}`}
    >
      <Icon
        aria-hidden="true"
        className={`size-4 shrink-0 ${state === "running" ? "motion-safe:animate-spin" : ""}`}
      />
      {children ?? t(`queue.state.${state}`)}
    </span>
  );
}

const segments: Partial<Record<string, string>> = {
  done: "bg-accent",
  failed: "bg-bad-fg",
  retry: "bg-warn-fg",
  blocked: "bg-warn-fg",
  not_applicable: "bg-line",
  not_yet_supported: "bg-line",
};

/** Six segments: finished steps, the running ones in motion. Never a percentage. */
function StepBar({ run }: { run: Run }) {
  const { t } = useI18n();
  const steps = STEPS.map((name) => run.steps.find((s) => s.step === name));
  return (
    <span
      role="img"
      aria-label={t("queue.stepsDone", {
        n: steps.filter((s) => s?.status === "done").length,
        total: steps.length,
      })}
      className="flex gap-1"
    >
      {steps.map((step, i) => (
        <span
          key={STEPS[i]}
          data-segment={step?.status}
          className={`h-1.5 flex-1 overflow-hidden rounded-full motion-safe:transition-colors motion-safe:duration-500 ${
            (step?.reason !== "upstream_failed" &&
              step?.reason !== "run_cancelled" &&
              segments[step?.status ?? ""]) ||
            "bg-line-strong"
          }`}
        >
          {step?.status === "running" && (
            <span className="block h-full w-1/2 rounded-full bg-accent motion-safe:animate-[queue-step_1.6s_ease-in-out_infinite]" />
          )}
        </span>
      ))}
    </span>
  );
}

/** "2 min ago", in the reader's language. */
export function Ago({ at, now }: { at: number; now: number }) {
  const { language } = useI18n();
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  const [value, unit] =
    minutes < 1
      ? ([0, "second"] as const)
      : minutes < 60
        ? ([minutes, "minute"] as const)
        : minutes < 1440
          ? ([Math.floor(minutes / 60), "hour"] as const)
          : ([Math.floor(minutes / 1440), "day"] as const);
  const date = new Date(at);
  return (
    <time dateTime={date.toISOString()} title={date.toLocaleString(language)}>
      {new Intl.RelativeTimeFormat(language, {
        numeric: "auto",
        style: "short",
      }).format(-value, unit)}
    </time>
  );
}

/** The name of a clip, or its number when it has none. */
export function useClipName() {
  const { t } = useI18n();
  return ({ name, clipId }: Pick<Row, "name" | "clipId">) =>
    name || t("queue.unnamed", { id: clipId });
}

/** A technical task in words, or its raw name when this interface does not know it. */
export function useTaskName() {
  const { t } = useI18n();
  return (step: string) =>
    step.startsWith("transcription.")
      ? t("queue.scope.transcription")
      : step.startsWith("voice.")
        ? t("queue.scope.voice")
        : step;
}

/** What goes on, or went wrong, beside the state of the row. */
function useBesides(row: Row): string[] {
  const { t } = useI18n();
  const taskName = useTaskName();
  const { runningSteps, runningTasks, failedTasks } = besides(row);
  const running = [
    ...runningSteps.map((step) => t(`clip.analysis.step.${step}`)),
    ...runningTasks.map((task) => taskName(task.step)),
  ].join(", ");
  const failed = failedTasks.map((task) => taskName(task.step)).join(", ");
  return [
    ...(running ? [t("queue.stillRunning", { what: running })] : []),
    ...(failed ? [t("queue.alsoFailed", { what: failed })] : []),
  ];
}

/** What the clip is at, and why it does not move when it does not. */
function useSituation(row: Row): { what: string; why?: string } {
  const { t } = useI18n();
  const known = useKnownText();
  const taskName = useTaskName();
  const { run, state, tasks } = row;
  const strange = unknownSteps(run)[0];
  if (strange)
    return {
      what: strange.step,
      why: t("queue.unknownStep", { step: strange.step }),
    };
  const cause = (code?: string) =>
    code ? (known(`queue.failure.causes.${code}`) ?? code) : undefined;
  const steps = currentSteps(row);
  if (steps.length > 0) {
    const [first] = steps;
    return {
      what: steps.map((s) => t(`clip.analysis.step.${s.step}`)).join(", "),
      why:
        state === "running"
          ? undefined
          : (cause(first.failure_code) ??
            known(`clip.analysis.reason.${first.reason}`)),
    };
  }
  // The state comes from a task no analysis follows, or the analysis has nothing left to run.
  if (tasks.length > 0 && !(run && state === "human"))
    return {
      what: tasks.map((task) => taskName(task.step)).join(", "),
      why: cause(tasks.find((task) => task.failure_code)?.failure_code),
    };
  if (run && state === "human")
    return { what: t("queue.voicesToCheck", { n: run.pending_voices }) };
  return { what: t(`queue.scope.${run?.scope ?? "full"}`) };
}

/** One clip in a dense list; the whole row opens its panel. */
export const QueueRow = memo(
  function QueueRow({
    row,
    now,
    fresh,
    moved,
    onOpen,
  }: {
    row: Row;
    now: number;
    /** The clip just arrived in this section. */
    fresh: boolean;
    /** The clip just left this section: where it is now. */
    moved?: { to?: Tab | "history" };
    onOpen: (row: Row) => void;
  }) {
    const { t } = useI18n();
    const { what, why } = useSituation(row);
    const also = useBesides(row);
    const clipName = useClipName();
    const duration = durationOf(row, now);
    const folder = folderOf(row.run);
    return (
      <li
        data-run-card={row.clipId}
        data-moved={moved ? (moved.to ?? "gone") : undefined}
        className={`border-b border-line [contain-intrinsic-size:auto_58px] [content-visibility:auto] ${
          fresh ? "motion-safe:animate-[queue-arrive_0.35s_ease-out]" : ""
        }`}
      >
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => onOpen(row)}
          className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto_16px] items-center gap-x-3 gap-y-1 rounded-md py-2.5 text-left hover:bg-side focus-visible:-outline-offset-2 md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_100px_16px] md:gap-x-4 ${moved ? "bg-side" : ""}`}
        >
          <span className="row-span-3 md:row-span-1">
            <ClipThumbnail clipId={row.clipId} />
          </span>
          <span className="col-start-2 min-w-0">
            <b className="block truncate font-medium">{clipName(row)}</b>
            <span className="hidden truncate text-xs text-mute md:block">
              {[
                folder.private ? t("queue.privateFolder") : folder.name,
                t("queue.clipNumber", { id: row.clipId }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <span className="col-span-2 col-start-2 row-start-3 min-w-0 md:col-span-1 md:col-start-3 md:row-start-1">
            {row.run && <StepBar run={row.run} />}
          </span>
          <span className="col-span-2 col-start-2 row-start-2 min-w-0 md:col-span-1 md:col-start-4 md:row-start-1">
            {moved ? (
              <span className="flex items-center gap-1.5 text-sm font-medium text-accent-ink">
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                {moved.to
                  ? t("queue.moved.to", { tab: t(`queue.tabs.${moved.to}`) })
                  : t("queue.moved.gone")}
              </span>
            ) : (
              <>
                <span className="flex min-w-0 items-center gap-1.5 text-sm">
                  <StateMark state={row.state} />
                  <span className="truncate">· {what}</span>
                </span>
                {why && (
                  <span
                    title={why}
                    className="line-clamp-2 text-xs text-mute md:block md:truncate"
                  >
                    {why}
                  </span>
                )}
                {also.map((text) => (
                  <span
                    key={text}
                    title={text}
                    className="block truncate text-xs"
                  >
                    {text}
                  </span>
                ))}
              </>
            )}
          </span>
          <span className="col-start-3 row-start-1 text-xs whitespace-nowrap text-mute md:col-start-5 md:text-sm md:whitespace-normal">
            <Ago at={lastActivity(row)} now={now} />
            {duration && (
              <span className="block text-xs tabular-nums">
                {t(`queue.time.${duration.of}`, {
                  time: formatTimecode(duration.seconds),
                })}
              </span>
            )}
          </span>
          <ChevronRight
            aria-hidden="true"
            className="col-start-4 row-span-3 row-start-1 size-4 text-mute md:col-start-6 md:row-span-1"
          />
        </button>
      </li>
    );
  },
  // A row is redrawn only when its own clip changed: a delta leaves the other runs untouched.
  (a, b) =>
    a.row.run === b.row.run &&
    a.row.state === b.row.state &&
    a.row.name === b.row.name &&
    a.row.tasks.length === b.row.tasks.length &&
    a.row.tasks.every((task, i) => task === b.row.tasks[i]) &&
    a.now === b.now &&
    a.fresh === b.fresh &&
    a.moved?.to === b.moved?.to &&
    !a.moved === !b.moved &&
    a.onOpen === b.onOpen,
);
