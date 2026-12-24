import { KeyRound } from "lucide-react";
import { useState } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import { AdminPage, AdminSection, DiagnosticNotice } from "../AdminPage";

/** The Exports screen: the corrected segments, then the master key, which is a secret. */
export function ExportsTab() {
  const { t } = useI18n();
  const { user } = useSession();
  return (
    <AdminPage
      title={t("admin.screens.exports")}
      lead={t("members.exportsLead")}
    >
      <AdminSection title={t("members.correctedSegments")}>
        <p className="text-mute">{t("members.exportHint")}</p>
        <div>
          <a
            href="/api/admin/segment-corrections/export?format=ndjson"
            className={buttonClass()}
          >
            {t("members.exportSegments")}
          </a>
        </div>
      </AdminSection>
      {user && isSuperAdministrator(user) && <MasterKey />}
    </AdminPage>
  );
}

function MasterKey() {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [key, setKey] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function exportKey() {
    setBusy(true);
    setFailure(undefined);
    try {
      const r = await api.POST("/api/admin/master-key/export", {
        params: { header: mutation(session?.csrf_token) },
      });
      if (r.data) setKey(r.data.master_key);
      else setFailure(errorCode(r.error) ?? "unknown");
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminSection
      title={t("members.masterKey")}
      action={
        <StatusPill tone="idle" icon={KeyRound}>
          {t("members.secret")}
        </StatusPill>
      }
    >
      <DiagnosticNotice tone="warn" role="note">
        <p>{t("members.masterSensitive")}</p>
        <p>{t("members.masterWarning")}</p>
      </DiagnosticNotice>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      <div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void exportKey()}
          className={buttonClass()}
        >
          {t("members.exportKey")}
        </button>
      </div>
      {key && (
        <>
          <StatusNotice>{t("members.masterShown")}</StatusNotice>
          <textarea
            readOnly
            aria-label={t("members.masterKey")}
            value={key}
            rows={2}
            className="rounded-lg border border-line-strong bg-surface p-2 font-mono break-all"
          />
        </>
      )}
    </AdminSection>
  );
}
