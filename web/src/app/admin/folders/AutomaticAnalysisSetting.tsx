import { useState } from "react";
import { api, mutation } from "../../api/client";
import { failure as failed, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert } from "../../components/Alert";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { AdminSection, Loaded, ToggleRow } from "../AdminPage";

const load = () =>
  guard<boolean>(async () => {
    const r = await api.GET("/api/admin/settings/automatic-analysis");
    return r.data ? { ok: true, value: r.data.enabled } : failed(r.error);
  });

/** The setting "Analyse complète automatique" (ADR 0035): on by default, changed at once. */
export function AutomaticAnalysisSetting() {
  const { t, error } = useI18n();
  const { session } = useSession();
  const { state, set, reload } = useLoaded(load);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function change(next: boolean) {
    set(next);
    setBusy(true);
    setFailure(undefined);
    const result = await guard<boolean>(async () => {
      const r = await api.PUT("/api/admin/settings/automatic-analysis", {
        params: { header: mutation(session?.csrf_token) },
        body: { enabled: next },
      });
      return r.data ? { ok: true, value: r.data.enabled } : failed(r.error);
    });
    setBusy(false);
    set(result.ok ? result.value : !next);
    if (!result.ok) setFailure(result.code);
  }

  return (
    <AdminSection title={t("folders.autoAnalysis.title")}>
      <Loaded state={state} onRetry={reload}>
        {(enabled) => (
          <ToggleRow
            label={t("folders.autoAnalysis.label")}
            help={t("folders.autoAnalysis.help")}
            checked={enabled}
            disabled={busy}
            onChange={(next) => void change(next)}
          />
        )}
      </Loaded>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
    </AdminSection>
  );
}
