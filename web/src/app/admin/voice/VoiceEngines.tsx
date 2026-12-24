import { useState, type FormEvent } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { failure as failed, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import {
  AdminSection,
  EmptyState,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";

const fetchEngines = () =>
  guard(async () => {
    const { data, error } = await api.GET("/api/admin/voice-engines");
    return data ? { ok: true as const, value: data } : failed(error);
  });

/** The trust keys belong to the operator; this form only imports signed releases. */
export function VoiceEngines() {
  const { t, error } = useI18n();
  const { user, session } = useSession();
  const { state, reload } = useLoaded(fetchEngines);
  const [envelope, setEnvelope] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [revoking, setRevoking] = useState<string>();
  const owner = user !== null && isSuperAdministrator(user);

  async function importRelease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(undefined);
    let body: { key_id: string; payload: string; signature: string };
    try {
      body = JSON.parse(envelope);
      if (
        !body ||
        [body.key_id, body.payload, body.signature].some(
          (v) => typeof v !== "string" || !v,
        )
      )
        throw new Error();
    } catch {
      setFailure("engine_release_untrusted");
      return;
    }
    setBusy(true);
    try {
      const result = await api.POST("/api/admin/voice-engines", {
        params: { header: mutation(session?.csrf_token) },
        body,
      });
      if (result.error) setFailure(errorCode(result.error) ?? "unknown");
      else {
        setEnvelope("");
        await reload();
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (!revoking) return;
    setBusy(true);
    setFailure(undefined);
    try {
      const result = await api.DELETE("/api/admin/voice-engines/{digest}", {
        params: {
          path: { digest: revoking },
          header: mutation(session?.csrf_token),
        },
      });
      if (result.error) setFailure(errorCode(result.error) ?? "unknown");
      else await reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
      setRevoking(undefined);
    }
  }

  return (
    <AdminSection title={t("voiceEngines.title")}>
      <p className="text-mute">{t("voiceEngines.lead")}</p>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      <Loaded state={state} onRetry={reload}>
        {({ engines }) =>
          engines.length === 0 ? (
            <EmptyState>{t("voiceEngines.empty")}</EmptyState>
          ) : (
            <ItemList label={t("voiceEngines.title")}>
              {engines.map(({ digest, revoked, manifest }) => (
                <ItemRow
                  key={digest}
                  name={`${manifest.engine} · ${manifest.version}`}
                  meta={
                    <>
                      <p>
                        {manifest.kind} · Python {manifest.python} ·{" "}
                        {manifest.platform} · CUDA {manifest.cuda}
                      </p>
                      <p>
                        {t("voiceEngines.constraints", {
                          disk: Math.ceil(manifest.disk_bytes / 1024 ** 2),
                          vram: Math.ceil(manifest.vram_bytes / 1024 ** 2),
                          license: manifest.license,
                        })}
                      </p>
                    </>
                  }
                  status={
                    revoked && (
                      <StatusPill tone="bad">
                        {t("voiceEngines.revoked")}
                      </StatusPill>
                    )
                  }
                  action={
                    !revoked &&
                    owner && (
                      <button
                        type="button"
                        className={buttonClass("danger")}
                        disabled={busy}
                        onClick={() => setRevoking(digest)}
                      >
                        {t("voiceEngines.revoke")}
                      </button>
                    )
                  }
                />
              ))}
            </ItemList>
          )
        }
      </Loaded>
      {owner && (
        <form onSubmit={importRelease} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            {t("voiceEngines.envelope")}
            <textarea
              value={envelope}
              onChange={(e) => setEnvelope(e.target.value)}
              required
              maxLength={400000}
              rows={4}
              className="rounded-lg border border-line-strong bg-surface p-3 font-mono"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !envelope.trim()}
            className={`${buttonClass("primary")} self-start`}
          >
            {t("voiceEngines.import")}
          </button>
        </form>
      )}
      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(open) => !open && !busy && setRevoking(undefined)}
        title={t("voiceEngines.revoke")}
        cancelLabel={t("voiceEngines.cancel")}
        confirmLabel={t("voiceEngines.revoke")}
        danger
        busy={busy}
        onConfirm={() => void revoke()}
      >
        {t("voiceEngines.revokeHint")}
      </ConfirmDialog>
    </AdminSection>
  );
}
