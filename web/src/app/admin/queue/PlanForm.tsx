import { useEffect, useState, type FormEvent } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { fetchWorkers } from "./workers";

type Run = components["schemas"]["ClipAnalysisRun"];
type Stake = components["schemas"]["ClipReanalysisStake"];
type Corrections = components["schemas"]["CorrectionsToReplace"];
type ForcedStep = Run["forced_steps"][number];

const KINDS = ["full", "steps", "single"] as const;
const FORCEABLE: ForcedStep[] = ["transcription", "indexing", "diarization"];

const input =
  "h-11 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink md:h-9";

/**
 * Schedules work on one clip: its whole analysis, chosen steps of it, or a single task on a clip
 * without an analysis. When the choice would make human work obsolete the server answers with the
 * consequences, they are shown, and nothing starts before the explicit confirmation.
 */
export function PlanForm({
  clipId,
  onStarted,
}: {
  clipId?: number;
  onStarted: () => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const { state, reload } = useLoaded(fetchWorkers);
  const [clip, setClip] = useState(clipId ? String(clipId) : "");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("full");
  const [again, setAgain] = useState(false);
  const [steps, setSteps] = useState<ForcedStep[]>([]);
  // When the server read the stake it showed: only the work that existed then is replaced.
  const [stake, setStake] = useState<{ lost: Stake; at?: string }>();
  const [corrections, setCorrections] = useState<Corrections>();
  const [failure, setFailure] = useState<string>();
  const [done, setDone] = useState<"started" | "scheduled">();
  const [busy, setBusy] = useState(false);

  const supported =
    state.status === "ready"
      ? state.value
          .filter((worker) => !worker.revoked_at)
          .flatMap((worker) => worker.supported_steps ?? [])
      : [];
  const singles = [
    supported.some((s) => s.startsWith("transcription.")) && "transcription",
    supported.some(
      (s) => s === "voice.*" || s.startsWith("voice.diarization."),
    ) && "voice",
  ].filter((s) => s !== false);
  const [chosen, setChosen] = useState("");
  const single = singles.find((s) => s === chosen);
  const noWorker =
    kind === "single" && state.status === "ready" && singles.length === 0;
  useEffect(() => {
    if (!noWorker) return;
    const timer = setInterval(reload, 5000);
    return () => clearInterval(timer);
  }, [noWorker, reload]);

  const missingStep = kind === "steps" && steps.length === 0;

  /** The single task, by the same calls as the clip page. */
  async function runSingle(confirm: boolean) {
    const params = {
      path: { id: Number(clip) },
      header: mutation(session?.csrf_token),
    };
    if (single === "voice") {
      const r = await api.POST("/api/admin/clips/{id}/voice", {
        params,
        body: {},
      });
      return r.error;
    }
    const r = await api.POST("/api/admin/clips/{id}/transcription", {
      params: {
        ...params,
        query: { confirm_replace_corrections: confirm || undefined },
      },
      body: {},
    });
    return r.error;
  }

  async function runAnalysis(confirm: boolean) {
    const r = await api.POST("/api/admin/clips/{id}/analysis", {
      params: {
        path: { id: Number(clip) },
        header: mutation(session?.csrf_token),
      },
      body: {
        scope: "full",
        mode: kind === "steps" ? "steps" : again ? "full" : "missing",
        ...(kind === "steps" ? { steps } : {}),
        ...(confirm
          ? {
              confirm_replace_corrections: true,
              confirm_replace_validations: true,
              ...(stake?.at ? { confirmed_stake_at: stake.at } : {}),
            }
          : {}),
      },
    });
    return r.error;
  }

  async function submit(confirm = false) {
    setBusy(true);
    setFailure(undefined);
    setDone(undefined);
    try {
      const refusal = (await (kind === "single"
        ? runSingle(confirm)
        : runAnalysis(confirm))) as
        | {
            error?: string;
            stake?: Stake;
            stake_at?: string;
            corrections?: Corrections;
          }
        | undefined;
      if (
        refusal?.error === "reanalysis_confirmation_required" &&
        refusal.stake
      )
        setStake({ lost: refusal.stake, at: refusal.stake_at });
      else if (
        refusal?.error === "corrections_would_be_replaced" &&
        refusal.corrections
      )
        setCorrections(refusal.corrections);
      else {
        setStake(undefined);
        setCorrections(undefined);
        if (refusal) setFailure(errorCode(refusal) ?? "unknown");
        else {
          setDone(kind === "single" ? "scheduled" : "started");
          onStarted();
        }
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  const lost = stake?.lost;
  return (
    <div className="rounded-xl bg-side p-4">
      <ConfirmDialog
        open={!!lost}
        onOpenChange={(open) => {
          if (!open) setStake(undefined);
        }}
        title={t("clip.reanalyze.confirmIntro")}
        cancelLabel={t("clip.reanalyze.back")}
        confirmLabel={t("clip.reanalyze.confirm")}
        busy={busy}
        onConfirm={() => void submit(true)}
      >
        {lost && (
          <>
            <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-sm">
              {lost.corrections && (
                <li>
                  {t("clip.reanalyze.stakeCorrections", {
                    text: lost.corrections.text_segments,
                    speaker: lost.corrections.speaker_segments,
                  })}
                </li>
              )}
              {lost.voice && (
                <li>
                  {t("clip.reanalyze.stakeVoice", {
                    speakers: lost.voice.validated_speakers,
                    samples: lost.voice.voice_samples,
                    corrections: lost.voice.speaker_corrections,
                  })}
                </li>
              )}
            </ul>
            <p className="m-0 mt-2 text-sm text-mute">
              {t("clip.reanalyze.kept")}
            </p>
          </>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={!!corrections}
        onOpenChange={(open) => {
          if (!open) setCorrections(undefined);
        }}
        title={t("queue.confirmTitle")}
        cancelLabel={t("queue.cancel")}
        confirmLabel={t("queue.confirm")}
        busy={busy}
        onConfirm={() => void submit(true)}
      >
        {corrections && (
          <p>
            {t("queue.confirmBody", {
              texts: corrections.text_segments,
              speakers: corrections.speaker_segments,
              authors: corrections.authors.join(", "),
            })}
          </p>
        )}
      </ConfirmDialog>
      <form
        data-plan
        aria-label={t("queue.plan.open")}
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          if (!missingStep) void submit();
        }}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t("queue.plan.clip")}
            <input
              type="number"
              min={1}
              required
              autoFocus
              value={clip}
              onChange={(e) => setClip(e.target.value)}
              className={`${input} w-36`}
            />
          </label>
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-1 text-sm font-medium">
              {t("queue.plan.what")}
            </legend>
            <div className="flex flex-wrap gap-x-5">
              {KINDS.map((value) => (
                <label
                  key={value}
                  className="flex min-h-11 items-center gap-2 text-sm md:min-h-9"
                >
                  <input
                    type="radio"
                    name="plan-kind"
                    checked={kind === value}
                    onChange={() => setKind(value)}
                  />
                  {t(`queue.plan.${value}`)}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        {kind === "full" && (
          <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-9">
            <input
              type="checkbox"
              checked={again}
              onChange={(e) => setAgain(e.target.checked)}
            />
            {t("queue.plan.again")}
          </label>
        )}
        {kind === "steps" && (
          <div className="flex flex-wrap gap-x-5">
            {FORCEABLE.map((step) => (
              <label
                key={step}
                className="flex min-h-11 items-center gap-2 text-sm md:min-h-9"
              >
                <input
                  type="checkbox"
                  checked={steps.includes(step)}
                  onChange={(e) =>
                    setSteps(
                      e.target.checked
                        ? [...steps, step]
                        : steps.filter((s) => s !== step),
                    )
                  }
                />
                {t(`clip.analysis.step.${step}`)}
              </label>
            ))}
          </div>
        )}
        {kind === "single" && singles.length > 0 && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t("queue.plan.step")}
            <select
              required
              value={single ?? ""}
              onChange={(e) => setChosen(e.target.value)}
              className={`${input} w-56 max-w-full`}
            >
              <option value="" disabled>
                {t("queue.plan.choose")}
              </option>
              {singles.map((step) => (
                <option key={step} value={step}>
                  {step === "voice"
                    ? t("queue.plan.voice")
                    : t("queue.scope.transcription")}
                </option>
              ))}
            </select>
          </label>
        )}
        {noWorker && (
          <p
            role="status"
            className="m-0 rounded-lg bg-warn-bg p-3 text-sm text-warn-fg"
          >
            {t("queue.plan.noWorker")}
          </p>
        )}
        <p className="m-0 max-w-3xl text-sm text-mute">
          {kind === "full"
            ? t(again ? "queue.plan.againHint" : "queue.plan.fullHint")
            : t(`queue.plan.${kind}Hint`)}
        </p>
        {missingStep && (
          <p role="note" className="m-0 text-sm text-warn-fg">
            {t("queue.plan.stepRequired")}
          </p>
        )}
        {state.status === "failed" && kind === "single" && (
          <ErrorAlert>{error(state.code)}</ErrorAlert>
        )}
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
        {done && <StatusNotice>{t(`queue.plan.${done}`)}</StatusNotice>}
        <div>
          <button
            disabled={busy || missingStep || (kind === "single" && !single)}
            className={buttonClass("primary")}
          >
            {t("queue.plan.start")}
          </button>
        </div>
      </form>
    </div>
  );
}
