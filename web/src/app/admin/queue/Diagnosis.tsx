import { useI18n } from "../../i18n";
import type { MessageKey } from "../../i18n/messages";

/** The text of a stable server code, or nothing when this interface does not know it. */
export function useKnownText() {
  const { t } = useI18n();
  return (key: string) => {
    const text = t(key as MessageKey);
    return text === key ? undefined : text;
  };
}

/** Cause, code and advised action of a failure, or the remedy of a wait, in the reader's language. */
export function Diagnosis({
  code,
  action,
  failed,
}: {
  code?: string;
  action?: string;
  failed: boolean;
}) {
  const { t } = useI18n();
  const known = useKnownText();
  const advice = action
    ? (known(`queue.failure.actions.${action}`) ?? action)
    : undefined;
  if (!failed && !code)
    return advice ? (
      <p
        data-remedy={action}
        className="m-0 mt-1 text-xs font-medium text-accent-ink"
      >
        {advice}
      </p>
    ) : null;
  const cause = code
    ? (known(`queue.failure.causes.${code}`) ?? code)
    : t("queue.failure.unknownCause");
  return (
    <div
      data-failure={code ?? "unknown"}
      className="mt-2 flex flex-col gap-1 rounded-lg bg-warn-bg p-2 text-xs text-warn-fg"
    >
      <p className="m-0">
        <strong>{t("queue.failure.cause")}</strong> : {cause}
        {code && (
          <>
            {" "}
            (<code data-failure-code>{code}</code>)
          </>
        )}
      </p>
      <p className="m-0" data-failure-action={action}>
        <strong>{t("queue.failure.action")}</strong> :{" "}
        {advice ?? t("queue.failure.noAction")}
      </p>
    </div>
  );
}

/**
 * Voice outcome of a finished run, from the voices the clip really has left to decide (the
 * Verification list), never from the run status: a completed run with some left is only
 * partially identified.
 */
export function IdentificationBadge({
  run,
}: {
  run: {
    status: string;
    pending_voices: number;
    steps: { step: string; status: string }[];
  };
}) {
  const { t } = useI18n();
  if (run.status !== "completed") return null;
  const voices = run.steps.find((s) => s.step === "matching");
  if (run.pending_voices > 0)
    return (
      <p
        data-identification="partial"
        className="m-0 mt-1 text-xs font-medium text-accent-ink"
      >
        {t("queue.partiallyIdentified")} ·{" "}
        {t("queue.voicesToCheck", { n: run.pending_voices })}
      </p>
    );
  if (!voices || voices.status === "not_applicable") return null;
  return (
    <p
      data-identification="complete"
      className="m-0 mt-1 text-xs font-medium text-mute"
    >
      {t("queue.identified")}
    </p>
  );
}
