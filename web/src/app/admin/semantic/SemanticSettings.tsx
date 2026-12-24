import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { failure as refused, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { Loaded, SettingRow, controlClass } from "../AdminPage";

const load = () =>
  guard(async () => {
    const [settings, status] = await Promise.all([
      api.GET("/api/admin/embeddings/settings"),
      api.GET("/api/admin/embeddings"),
    ]);
    return settings.data && status.data
      ? { ok: true, value: { settings: settings.data, status: status.data } }
      : refused(settings.error ?? status.error);
  });

type Proof = {
  url: string;
  model: string;
  token: string;
  dimensions: number;
  expiresAt: number;
};

export function SemanticSettings({
  onSaved,
  secondaryAction,
}: {
  onSaved?: () => Promise<void>;
  secondaryAction?: React.ReactNode;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const { state, reload } = useLoaded(load);
  const [url, setURL] = useState<string>();
  const [model, setModel] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  // Only the latest Test counts: a slow answer for older values must not replace a newer proof.
  const latestTest = useRef(0);
  // The proof of a successful Test, valid for the exact values tested and for a short time only.
  const [proof, setProof] = useState<Proof>();
  const [expired, setExpired] = useState(false);
  const proofExpiresAt = proof?.expiresAt;
  useEffect(() => {
    if (proofExpiresAt === undefined) return;
    const timer = setTimeout(
      () => {
        setProof(undefined);
        setExpired(true);
      },
      Math.max(0, proofExpiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [proofExpiresAt]);
  if (state.status !== "ready")
    return (
      <div className="flex flex-col items-start gap-4">
        <Loaded state={state} onRetry={reload}>
          {() => null}
        </Loaded>
        {state.status === "failed" && secondaryAction}
      </div>
    );
  const { settings, status } = state.value;
  const values = {
    url: (url ?? settings.url).trim(),
    model: (model ?? settings.model).trim(),
  };
  const validated = proof?.url === values.url && proof.model === values.model;
  // Any edit voids the previous Test: the proof only ever covers what was tested.
  function edit(change: () => void) {
    change();
    latestTest.current += 1; // a Test still running is for values that are gone
    setTesting(false);
    setProof(undefined);
    setExpired(false);
    setFailure(undefined);
    setSaved(false);
  }
  async function runTest() {
    const tested = values;
    const run = ++latestTest.current;
    setTesting(true);
    setFailure(undefined);
    setSaved(false);
    setExpired(false);
    setProof(undefined);
    try {
      const result = await api.POST("/api/admin/embeddings/settings/test", {
        params: { header: mutation(session?.csrf_token) },
        body: tested,
      });
      if (run !== latestTest.current) return;
      if (result.error || !result.data) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      setProof({
        ...tested,
        token: result.data.validation_token,
        dimensions: result.data.dimensions,
        expiresAt: Date.parse(result.data.expires_at),
      });
    } catch {
      if (run === latestTest.current) setFailure("unavailable");
    } finally {
      if (run === latestTest.current) setTesting(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proof || !validated || busy) return;
    setBusy(true);
    setFailure(undefined);
    setSaved(false);
    try {
      const result = await api.PUT("/api/admin/embeddings/settings", {
        params: { header: mutation(session?.csrf_token) },
        body: { ...values, validation_token: proof.token },
      });
      if (result.error) {
        const code = errorCode(result.error) ?? "unknown";
        // A refused proof is spent or stale: back to "not validated".
        if (code.startsWith("embedding_validation_")) setProof(undefined);
        setFailure(code);
        return;
      }
      setProof(undefined);
      setSaved(true);
      reload();
      await onSaved?.();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p>
          <StatusPill tone={status.model ? "ok" : "idle"}>
            {status.model
              ? t("setup.semantic.active", { model: status.model })
              : t("setup.semantic.inactive")}
          </StatusPill>
        </p>
        <p className="text-mute">
          {t("setup.semantic.counts", {
            done: status.indexed_segments,
            pending: status.pending,
            reindex: status.reindex_pending,
          })}
        </p>
        {status.candidate_model && (
          <p>
            {t("setup.semantic.candidate", {
              model: status.candidate_model,
              pending: status.candidate_pending ?? 0,
            })}
          </p>
        )}
      </div>
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <div>
          <SettingRow
            label={t("setup.semantic.url")}
            help={
              settings.url_from_environment
                ? t("setup.semantic.environment")
                : undefined
            }
          >
            {(field) => (
              <input
                {...field}
                type="url"
                placeholder="http://embed:11434/v1/embeddings"
                required
                value={url ?? settings.url}
                onChange={(e) => edit(() => setURL(e.target.value))}
                disabled={settings.url_from_environment}
                className={controlClass}
              />
            )}
          </SettingRow>
          <SettingRow
            label={t("setup.semantic.model")}
            help={
              settings.model_from_environment
                ? t("setup.semantic.environment")
                : undefined
            }
          >
            {(field) => (
              <input
                {...field}
                maxLength={128}
                required
                value={model ?? settings.model}
                onChange={(e) => edit(() => setModel(e.target.value))}
                disabled={settings.model_from_environment}
                className={controlClass}
              />
            )}
          </SettingRow>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {secondaryAction}
          <button
            type="button"
            disabled={testing || busy}
            onClick={() => void runTest()}
            className={buttonClass("secondary")}
          >
            {testing ? t("setup.semantic.testing") : t("setup.semantic.test")}
          </button>
          <button
            type="submit"
            disabled={!validated || busy || testing}
            aria-describedby="semantic-state"
            className={buttonClass("primary")}
          >
            {t("setup.semantic.save")}
          </button>
          <span id="semantic-state">
            <StatusPill tone={validated ? "ok" : "idle"}>
              {validated
                ? t("setup.semantic.validated")
                : t("setup.semantic.notValidated")}
            </StatusPill>
          </span>
        </div>
        <div aria-live="polite" className="flex flex-col gap-2">
          {testing && (
            <StatusNotice>{t("setup.semantic.testing")}</StatusNotice>
          )}
          {validated && proof && (
            <StatusNotice>
              {t("setup.semantic.tested", { dimensions: proof.dimensions })}
            </StatusNotice>
          )}
          {expired && <ErrorAlert>{t("setup.semantic.expired")}</ErrorAlert>}
          {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
          {saved && <StatusNotice>{t("setup.semantic.saved")}</StatusNotice>}
        </div>
      </form>
    </div>
  );
}
