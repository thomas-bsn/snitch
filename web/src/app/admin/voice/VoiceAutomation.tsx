import { useState } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { AdminSection, DiagnosticNotice, Fact, Facts } from "../AdminPage";

type Accuracy = components["schemas"]["VoiceAccuracy"];

const pct = (x: number | null) =>
  x === null ? null : `${Math.round(x * 100)}%`;

/** The one switch of automatic attribution, with the precision it is decided on. */
export function VoiceAutomation({
  accuracy,
  onChanged,
}: {
  accuracy: Accuracy;
  onChanged: () => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const headers = mutation(session?.csrf_token);
  const [confirming, setConfirming] = useState(false);
  const [forced, setForced] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const enabled = accuracy.auto_enabled;
  const unmet = !accuracy.criteria.met;
  const precision = pct(accuracy.evaluation.precision);
  async function apply(next: boolean, confirmUnmet: boolean) {
    setBusy(true);
    setFailure(undefined);
    try {
      const r = await api.PUT("/api/admin/voice-automation", {
        params: { header: headers },
        body: { enabled: next, confirm_unmet_criteria: confirmUnmet },
      });
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else onChanged();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
      setConfirming(false);
      setForced(false);
    }
  }
  return (
    <AdminSection
      title={t("voiceAdmin.automation")}
      action={
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={t("voiceAdmin.automation")}
          aria-describedby="voice-auto-state"
          disabled={busy}
          onClick={() =>
            enabled ? void apply(false, false) : setConfirming(true)
          }
          className={`relative h-11 w-14 shrink-0 rounded-full border transition-colors disabled:opacity-60 md:h-8 md:w-12 ${
            enabled
              ? "border-accent-solid bg-accent-solid"
              : "border-line-strong bg-side"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-surface shadow transition-all md:h-5 md:w-5 ${
              enabled ? "left-7 md:left-6" : "left-1"
            }`}
          />
        </button>
      }
    >
      <div className="flex max-w-2xl flex-col gap-2">
        <p id="voice-auto-state">
          {enabled ? t("voiceAdmin.enabled") : t("voiceAdmin.disabled")}
        </p>
        <p className="text-mute">{t("voiceScreen.autoHint")}</p>
        <Facts>
          <Fact label={t("voiceScreen.measured")}>
            {precision ?? t("voiceAdmin.notMeasured")}
          </Fact>
        </Facts>
        {accuracy.calibration.group && !accuracy.calibration.thresholds && (
          <DiagnosticNotice tone="warn">
            {t("voiceScreen.autoSuspended")}
          </DiagnosticNotice>
        )}
        {accuracy.activation_proposed && (
          <StatusNotice>{t("voiceAdmin.proposed")}</StatusNotice>
        )}
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => {
          if (!open) {
            setConfirming(false);
            setForced(false);
          }
        }}
        title={t("voiceScreen.enableTitle")}
        cancelLabel={t("voiceModels.cancelDialog")}
        confirmLabel={t("voiceAdmin.enable")}
        busy={busy}
        confirmDisabled={unmet && !forced}
        onConfirm={() => void apply(true, unmet && forced)}
      >
        <p>{t("voiceScreen.enableText")}</p>
        <p>
          {t("voiceScreen.enableMeasure", {
            value: precision ?? t("voiceAdmin.notMeasured"),
          })}
        </p>
        {unmet && (
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={forced}
              onChange={(e) => setForced(e.target.checked)}
            />
            {t("voiceAdmin.force")}
          </label>
        )}
      </ConfirmDialog>
    </AdminSection>
  );
}
