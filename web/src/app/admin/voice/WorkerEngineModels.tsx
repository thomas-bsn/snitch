import { useCallback, useEffect, useState } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded, type Result } from "../../api/loaded";
import { Clock3 } from "lucide-react";
import { ErrorAlert } from "../../components/Alert";
import { StatusPill } from "../../components/StatusPill";
import { controlClass, EmptyState } from "../AdminPage";
import { useI18n } from "../../i18n";
import { buttonClass } from "../../components/buttons";
import { useFormatDate } from "../format";
import { useSession } from "../../session";
import type { components } from "../../../api.gen";
import type { Release } from "./engineOrders";

type Binding = components["schemas"]["RuntimeBinding"];

async function fetchBindings(): Promise<Result<Binding[]>> {
  try {
    const { data, error } = await api.GET("/api/admin/voice-engines/bindings");
    return data
      ? { ok: true, value: data.bindings }
      : { ok: false, code: errorCode(error) ?? "unknown" };
  } catch {
    return { ok: false, code: "unavailable" };
  }
}

const causes = [
  "disk_full",
  "runtime_incompatible",
  "inference_failed",
  "invalid_order",
  "hf_network",
] as const;
/** A cause the interface has a text for; anything else reads as an unusable runtime. */
const causeOf = (code: string) =>
  causes.find((c) => c === code) ?? "runtime_incompatible";

/** The other approved versions of the same engine a model can move to. A revoked version is never offered. */
export function updateTargets(binding: Binding, releases: Release[]) {
  return releases.filter(
    (r) =>
      !r.revoked &&
      r.manifest.engine === binding.engine &&
      r.manifest.kind === binding.kind &&
      r.digest !== binding.digest,
  );
}

/**
 * Ready models of the chosen Worker: update their runtime or go back to the previous one. Every change is an
 * explicit order, shown with its plan first; the model keeps serving on its current runtime meanwhile.
 */
export function WorkerEngineModels({
  workerId,
  releases,
}: {
  workerId: string;
  releases: Release[];
}) {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { session } = useSession();
  const loaded = useLoaded(useCallback(fetchBindings, []));
  const [target, setTarget] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const bindings =
    loaded.state.status === "ready"
      ? loaded.state.value.filter((b) => b.worker_id === workerId)
      : [];
  const reload = loaded.reload;
  const waiting = bindings.some((b) => b.pending);
  // An order in progress moves on its own: the view follows it without a click.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(reload, 4000);
    return () => clearInterval(timer);
  }, [waiting, reload]);

  async function order(
    binding: Binding,
    intent: "update" | "rollback",
    runtime: { digest: string } | { version: string },
  ) {
    setBusy(true);
    setFailure(undefined);
    try {
      const result = await api.POST("/api/admin/voice-model-runtime-orders", {
        params: { header: mutation(session?.csrf_token) },
        body: {
          worker_id: binding.worker_id,
          model_id: binding.model_id,
          ...runtime,
          intent,
          idempotency_key: crypto.randomUUID(),
        },
      });
      if (result.error) {
        const code = errorCode(result.error) ?? "unknown";
        setFailure(
          intent === "rollback" && code === "engine_not_installed"
            ? t("workerEngines.models.notHeld")
            : error(code),
        );
      }
    } catch {
      setFailure(error("unavailable"));
    } finally {
      setBusy(false);
      setConfirming(undefined);
      reload();
    }
  }

  if (loaded.state.status !== "ready") return null;
  return (
    <section
      aria-labelledby="engine-models-title"
      className="flex flex-col gap-2"
    >
      <h4 id="engine-models-title" className="font-semibold">
        {t("workerEngines.models.title")}
      </h4>
      <p className="block text-sm text-mute">
        {t("workerEngines.models.lead")}
      </p>
      {failure && <ErrorAlert>{failure}</ErrorAlert>}
      {bindings.length === 0 && (
        <EmptyState>{t("workerEngines.models.none")}</EmptyState>
      )}
      {bindings.map((b) => {
        const family = b.family !== "";
        const targets = family ? [] : updateTargets(b, releases);
        const key = b.model_id;
        const chosen = targets.find((r) => r.digest === target[key]);
        // A model of an on-demand family moves to a version of the family: a known one or any version typed.
        const typed = (target[key] ?? "").trim();
        const chosenVersion =
          family && typed && typed !== b.version ? typed : undefined;
        return (
          <div
            key={key}
            className="flex flex-col gap-1.5 border-b border-line py-3 last:border-0"
          >
            <p className="font-medium">{b.model_label || b.model_id}</p>
            <span className="block text-sm text-mute">
              {b.version
                ? t("workerEngines.models.bound", { version: b.version })
                : t("workerEngines.models.unknown")}
            </span>
            {b.revoked && (
              <span className="block text-sm text-warn-fg">
                {t("workerEngines.models.revoked")}
              </span>
            )}
            {b.pending && (
              <div aria-live="polite">
                <StatusPill tone="busy" icon={Clock3}>
                  {t("workerEngines.models.pending", {
                    intent: t(
                      `workerEngines.models.intent.${b.pending.intent}`,
                    ),
                    version: b.pending.version,
                    status: t(
                      `workerEngines.models.status.${b.pending.status}`,
                    ),
                  })}
                </StatusPill>
              </div>
            )}
            {!b.pending && (
              <div className="flex flex-wrap items-center gap-2">
                {family ? (
                  <>
                    <input
                      type="text"
                      className={`${controlClass} max-w-56`}
                      list={`versions-${key}`}
                      value={target[key] ?? ""}
                      maxLength={64}
                      spellCheck={false}
                      autoComplete="off"
                      placeholder={t("workerEngines.models.chooseVersion")}
                      aria-label={t("workerEngines.models.target", {
                        model: b.model_label || b.model_id,
                      })}
                      onChange={(e) => {
                        setTarget((all) => ({ ...all, [key]: e.target.value }));
                        setConfirming(undefined);
                      }}
                    />
                    <datalist id={`versions-${key}`}>
                      {b.versions
                        .filter((v) => v !== b.version)
                        .map((v) => (
                          <option key={v} value={v} />
                        ))}
                    </datalist>
                  </>
                ) : (
                  <select
                    className="snitch-select max-w-56"
                    value={target[key] ?? ""}
                    aria-label={t("workerEngines.models.target", {
                      model: b.model_label || b.model_id,
                    })}
                    onChange={(e) => {
                      setTarget((all) => ({ ...all, [key]: e.target.value }));
                      setConfirming(undefined);
                    }}
                  >
                    <option value="">{t("workerEngines.models.choose")}</option>
                    {targets.map((r) => (
                      <option key={r.digest} value={r.digest}>
                        {r.manifest.version}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className={buttonClass()}
                  disabled={busy || !(chosen || chosenVersion)}
                  onClick={() => setConfirming(`update:${key}`)}
                >
                  {t("workerEngines.models.update")}
                </button>
                {b.previous_digest && !b.previous_revoked && (
                  <button
                    type="button"
                    className={buttonClass()}
                    disabled={busy}
                    onClick={() => setConfirming(`rollback:${key}`)}
                  >
                    {t("workerEngines.models.rollback", {
                      version: b.previous_version,
                    })}
                  </button>
                )}
              </div>
            )}
            {!family && targets.length === 0 && !b.pending && (
              <span className="block text-sm text-mute">
                {t("workerEngines.models.noTarget")}
              </span>
            )}
            {b.previous_digest && b.previous_revoked && (
              <span className="block text-sm text-warn-fg">
                {t("workerEngines.models.rollbackBlocked", {
                  version: b.previous_version,
                })}
              </span>
            )}
            {confirming === `update:${key}` && (chosen || chosenVersion) && (
              <div
                className="flex min-w-0 flex-1 basis-52 flex-col gap-1"
                aria-live="polite"
              >
                <span>
                  {chosen
                    ? t("workerEngines.models.plan", {
                        version: chosen.manifest.version,
                        disk: Math.ceil(chosen.manifest.disk_bytes / 1024 ** 2),
                      })
                    : t("workerEngines.models.planFamily", {
                        version: chosenVersion ?? "",
                      })}
                </span>
                <button
                  type="button"
                  className={buttonClass("primary")}
                  disabled={busy}
                  onClick={() =>
                    void order(
                      b,
                      "update",
                      chosen
                        ? { digest: chosen.digest }
                        : { version: chosenVersion ?? "" },
                    )
                  }
                >
                  {t("workerEngines.models.confirm")}
                </button>
              </div>
            )}
            {confirming === `rollback:${key}` && (
              <div
                className="flex min-w-0 flex-1 basis-52 flex-col gap-1"
                aria-live="polite"
              >
                <span>
                  {t("workerEngines.models.rollbackPlan", {
                    version: b.previous_version,
                  })}
                </span>
                <button
                  type="button"
                  className={buttonClass("primary")}
                  disabled={busy}
                  onClick={() =>
                    void order(b, "rollback", { digest: b.previous_digest })
                  }
                >
                  {t("workerEngines.models.rollback", {
                    version: b.previous_version,
                  })}
                </button>
              </div>
            )}
            {b.history.length > 0 && (
              <details>
                <summary className="cursor-pointer py-3 text-mute md:py-1">
                  {t("workerEngines.models.history")}
                </summary>
                <ol className="flex flex-col gap-1 pb-2 text-sm text-mute">
                  {b.history.map((h, i) => (
                    <li
                      key={i}
                      className={h.ignored ? "text-warn-fg" : undefined}
                    >
                      {formatDate(h.created_at)} ·{" "}
                      {t(`workerEngines.models.intent.${h.intent}`)} {h.version}{" "}
                      · {t(`workerEngines.models.state.${h.state}`)}
                      {h.cause_code &&
                        ` · ${t(`workerEngines.models.cause.${causeOf(h.cause_code)}`)}`}
                      {h.ignored &&
                        ` · ${t("workerEngines.models.ignored", { reason: h.reason })}`}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        );
      })}
    </section>
  );
}
