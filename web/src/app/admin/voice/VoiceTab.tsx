import { useEffect } from "react";
import { api } from "../../api/client";
import { failure, guard, useLoaded } from "../../api/loaded";
import { useI18n } from "../../i18n";
import { AdminPage, Loaded, StaleNotice } from "../AdminPage";
import { VoiceWorkspace } from "./VoiceWorkspace";

const load = () =>
  guard(async () => {
    const [
      overview,
      models,
      eligibility,
      scoreMode,
      matching,
      accuracy,
      workers,
    ] = await Promise.all([
      api.GET("/api/admin/voice-overview"),
      api.GET("/api/admin/voice-models"),
      api.GET("/api/admin/voice-eligibility"),
      api.GET("/api/admin/voice-score-mode"),
      api.GET("/api/voice-matching"),
      api.GET("/api/admin/voice-accuracy"),
      api.GET("/api/admin/voice-models/workers"),
    ]);
    if (
      overview.data &&
      models.data &&
      eligibility.data &&
      scoreMode.data &&
      matching.data &&
      accuracy.data &&
      workers.data
    )
      return {
        ok: true as const,
        value: {
          overview: overview.data,
          models: models.data,
          eligibility: eligibility.data,
          scoreMode: scoreMode.data,
          matching: matching.data,
          accuracy: accuracy.data,
          workers: workers.data,
        },
      };
    return failure(
      overview.error ??
        models.error ??
        eligibility.error ??
        scoreMode.error ??
        matching.error ??
        accuracy.error ??
        workers.error,
    );
  });

/** Shared live data for the Worker matrix, catalogue and history. */
export function VoiceTab() {
  const { t } = useI18n();
  // Read again on a timer: a failed read must not take away a dialog or a field being filled.
  const { state, reload } = useLoaded(load, true);
  const preparing =
    state.status === "ready" &&
    state.value.workers.workers.some((w) =>
      w.models.some((m) =>
        [
          "requested",
          "downloading",
          "verifying",
          "switching",
          "removing",
        ].includes(m.state),
      ),
    );
  useEffect(() => {
    const timer = window.setInterval(reload, preparing ? 3000 : 10000);
    return () => window.clearInterval(timer);
  }, [preparing, reload]);
  if (state.status !== "ready")
    return (
      <AdminPage
        title={t("admin.screens.voice")}
        lead={t("voiceWorkspace.lead")}
      >
        <Loaded state={state} onRetry={reload}>
          {() => null}
        </Loaded>
      </AdminPage>
    );
  const { models, workers, ...rest } = state.value;
  return (
    <VoiceWorkspace
      {...rest}
      catalogue={models}
      workers={workers.workers}
      onChanged={reload}
      notice={
        state.stale && <StaleNotice code={state.stale} onRetry={reload} />
      }
    />
  );
}
