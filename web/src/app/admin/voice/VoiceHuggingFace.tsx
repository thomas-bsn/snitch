import { useState, type FormEvent } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { failure as failed, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Field } from "../../components/Field";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import type { MessageKey } from "../../i18n/messages";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import {
  AdminSection,
  DiagnosticNotice,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";

const fetchStatus = () =>
  guard(async () => {
    const { data, error } = await api.GET("/api/admin/hf-token");
    return data ? { ok: true as const, value: data } : failed(error);
  });

const stateTones: Record<string, PillTone> = {
  synced: "ok",
  pending: "idle",
  error: "bad",
};
const stateLabels: Record<string, MessageKey> = {
  synced: "voiceAdmin.hf.state.synced",
  pending: "voiceAdmin.hf.state.pending",
  error: "voiceAdmin.hf.state.error",
};
const sourceLabels: Record<string, MessageKey> = {
  central: "voiceAdmin.hf.source.central",
  local: "voiceAdmin.hf.source.local",
  none: "voiceAdmin.hf.source.none",
  unknown: "voiceAdmin.hf.source.unknown",
};

/**
 * The central Hugging Face token: entered once, kept encrypted, never shown again. Each Worker's
 * synchronisation is shown beside it. Only the Super-administrator can save, replace or remove it.
 */
export function VoiceHuggingFace() {
  const { t, error } = useI18n();
  const { user, session } = useSession();
  const { state, reload } = useLoaded(fetchStatus);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState<"saved" | "removed">();
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const owner = user !== null && isSuperAdministrator(user);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFailure(undefined);
    setNotice(undefined);
    try {
      const result = await api.PUT("/api/admin/hf-token", {
        params: { header: mutation(session?.csrf_token) },
        body: { token: token.trim() },
      });
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unavailable");
        return;
      }
      setToken("");
      setNotice("saved");
      await reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setFailure(undefined);
    setNotice(undefined);
    try {
      const result = await api.DELETE("/api/admin/hf-token", {
        params: { header: mutation(session?.csrf_token) },
      });
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unavailable");
        return;
      }
      setNotice("removed");
      await reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
      setConfirmRemoval(false);
    }
  }

  if (state.status !== "ready")
    return (
      <AdminSection title={t("voiceAdmin.hf.title")}>
        <Loaded state={state} onRetry={reload}>
          {() => null}
        </Loaded>
      </AdminSection>
    );

  const view = state.value;
  const configuredText = view.configured
    ? t("voiceAdmin.hf.configured")
    : view.unreadable
      ? t("voiceAdmin.hf.unreadable")
      : t("voiceAdmin.hf.absent");

  return (
    <AdminSection title={t("voiceAdmin.hf.title")}>
      <p className="max-w-2xl text-mute">{t("voiceAdmin.hf.lead")}</p>
      {view.unreadable ? (
        <DiagnosticNotice tone="bad">{configuredText}</DiagnosticNotice>
      ) : (
        <p role="status">{configuredText}</p>
      )}
      {notice && (
        <StatusNotice>
          {notice === "saved"
            ? t("voiceAdmin.hf.savedNotice")
            : t("voiceAdmin.hf.removedNotice")}
        </StatusNotice>
      )}
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {!owner ? (
        <p className="text-mute">{t("voiceAdmin.hf.owner")}</p>
      ) : (
        <form onSubmit={save} className="flex max-w-xl flex-col gap-3">
          <Field
            label={t("voiceAdmin.hf.field")}
            hint={t("voiceAdmin.hf.hint")}
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
            required
            maxLength={210}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || token.trim() === ""}
              className={buttonClass("primary")}
            >
              {view.configured
                ? t("voiceAdmin.hf.replace")
                : t("voiceAdmin.hf.save")}
            </button>
            {view.configured && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRemoval(true)}
                className={buttonClass("danger")}
              >
                {t("voiceAdmin.hf.remove")}
              </button>
            )}
          </div>
        </form>
      )}
      {view.workers.length > 0 && (
        <>
          <h4 className="mt-2 font-semibold">
            {t("voiceAdmin.hf.workersTitle")}
          </h4>
          <p className="text-mute">{t("voiceAdmin.hf.workersLead")}</p>
          <ItemList label={t("voiceAdmin.hf.workersTitle")}>
            {view.workers.map((worker) => (
              <ItemRow
                key={worker.id}
                name={worker.name}
                meta={
                  <>
                    <p>
                      {t(
                        sourceLabels[worker.source || "unknown"] ??
                          "voiceAdmin.hf.source.unknown",
                      )}
                    </p>
                    {worker.error_code && (
                      <p className="text-bad-fg">{error(worker.error_code)}</p>
                    )}
                  </>
                }
                status={
                  <StatusPill tone={stateTones[worker.state] ?? "idle"}>
                    {t(
                      stateLabels[worker.state] ??
                        "voiceAdmin.hf.state.pending",
                    )}
                  </StatusPill>
                }
              />
            ))}
          </ItemList>
        </>
      )}
      <ConfirmDialog
        open={confirmRemoval}
        onOpenChange={(open) => !open && setConfirmRemoval(false)}
        title={t("voiceAdmin.hf.remove")}
        cancelLabel={t("voiceAdmin.hf.cancelRemove")}
        confirmLabel={t("voiceAdmin.hf.remove")}
        onConfirm={() => void remove()}
        danger
        busy={busy}
      >
        {t("voiceAdmin.hf.removeHint")}
      </ConfirmDialog>
    </AdminSection>
  );
}
