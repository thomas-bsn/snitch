import { useCallback, useEffect, useState } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded, type Result } from "../../api/loaded";
import { ErrorAlert } from "../../components/Alert";
import { Modal } from "../../components/Modal";
import { useI18n } from "../../i18n";
import { buttonClass } from "../../components/buttons";
import { controlClass, EmptyState } from "../AdminPage";
import { choiceButton } from "./VoiceModelUI";
import { useSession } from "../../session";
import { WorkerHardware } from "./WorkerHardware";
import {
  engineTargets,
  type EngineEntry,
  type EngineWorker,
} from "./engineOrders";

type Family = components["schemas"]["EngineFamily"];
type Plan = components["schemas"]["OnDemandEnginePlan"];

type Props = {
  /** A failed on-demand engine being replaced: its family and task are fixed, only the version changes. */
  replacing?: EngineEntry;
  worker: EngineWorker;
  workers: EngineWorker[];
  checked: string[];
  busy: boolean;
  onClose: () => void;
  onOrder: (
    family: string,
    version: string,
    workerIds: string[],
    kind?: string,
  ) => Promise<void>;
};

async function fetchFamilies(): Promise<Result<Family[]>> {
  try {
    const { data, error } = await api.GET("/api/admin/voice-engines/families");
    return data
      ? { ok: true, value: data.families }
      : { ok: false, code: errorCode(error) ?? "unknown" };
  } catch {
    return { ok: false, code: "unavailable" };
  }
}

const gibibytes = (bytes: number) => Math.round((bytes / 1024 ** 3) * 10) / 10;
const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));

/**
 * Add an engine from the families Snitch supports: the default version is pre-filled and editable, the plan is
 * computed by the server (hardware of each Worker included) and nothing is ordered before the confirmation.
 */
export function WorkerEngineAdd({
  replacing,
  worker,
  workers,
  checked,
  busy,
  onClose,
  onOrder,
}: Props) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const families = useLoaded(useCallback(fetchFamilies, []));
  const [familyKey, setFamilyKey] = useState("");
  const [typed, setTyped] = useState<{ family: string; value: string }>();
  const [source, setSource] = useState<"official" | "git">("official");
  const [commit, setCommit] = useState("");
  const [scope, setScope] = useState<"this" | "checked">("this");
  const [plan, setPlan] = useState<{
    key: string;
    plan?: Plan;
    code?: string;
  }>();
  const list = families.state.status === "ready" ? families.state.value : [];
  const family = replacing
    ? list.find((f) => f.engine === replacing.engine)
    : (list.find((f) => f.family === familyKey) ?? list[0]);
  const kind = replacing?.kind;
  // The version follows the family until the administrator edits it.
  const official =
    typed && typed.family === family?.family
      ? typed.value
      : (family?.default_version ?? "");
  // A family that names a Git repository can also be installed from one pinned commit: the version is then
  // "git-" and the 40-character commit, and nothing else (the repository is the server's, never typed here).
  const gitRepository = family?.git_repository ?? "";
  const useGit = source === "git" && gitRepository !== "";
  const commitValue = commit.trim().toLowerCase();
  const gitValid = /^[0-9a-f]{40}$/.test(commitValue);
  const version = useGit ? (gitValid ? `git-${commitValue}` : "") : official;
  const targets = engineTargets(workers, worker, checked, scope);
  const ids = targets.map((w) => w.worker_id);
  const key = `${family?.family}|${kind ?? ""}|${version.trim()}|${ids.join(",")}`;
  const csrf = session?.csrf_token;

  useEffect(() => {
    if (!family || ids.length === 0 || !version.trim()) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const { data, error: failure } = await api.POST(
          "/api/admin/voice-engines/on-demand-plan",
          {
            params: { header: mutation(csrf) },
            body: {
              family: family.family,
              version: version.trim(),
              worker_ids: ids,
              ...(kind ? { kind } : {}),
            },
          },
        );
        if (current)
          setPlan(
            data
              ? { key, plan: data }
              : { key, code: errorCode(failure) ?? "unknown" },
          );
      } catch {
        if (current) setPlan({ key, code: "unavailable" });
      }
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // `key` summarises family, version and Workers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, csrf]);

  const fresh = plan?.key === key ? plan : undefined;
  const result = fresh?.plan;
  const nameOf = (id: string) =>
    workers.find((w) => w.worker_id === id)?.name ?? id;
  const accepted = result?.workers.filter((w) => w.status === "ok") ?? [];
  const refusedList = result?.workers.filter((w) => w.status !== "ok") ?? [];

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !busy && onClose()}
      title={t("workerEngines.addTitle", { worker: worker.name })}
      closeLabel={t("voiceModels.byWorker.close")}
      variant="wide"
    >
      <p className="text-mute">
        {replacing
          ? t("workerEngines.action.replaceLead", { engine: replacing.engine })
          : t("workerEngines.family.lead")}
      </p>
      <WorkerHardware worker={worker} />
      {families.state.status === "loading" && (
        <p role="status">{t("workerEngines.family.loading")}</p>
      )}
      {families.state.status === "failed" && (
        <ErrorAlert>{error(families.state.code)}</ErrorAlert>
      )}
      {families.state.status === "ready" && list.length === 0 && (
        <EmptyState>{t("workerEngines.family.none")}</EmptyState>
      )}
      {family && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1">
            {t("workerEngines.family.choose")}
            <select
              className="snitch-select"
              value={family.family}
              disabled={!!replacing}
              onChange={(e) => setFamilyKey(e.target.value)}
            >
              {list.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.engine}
                </option>
              ))}
            </select>
          </label>
          <span className="block text-sm text-mute">
            {t("workerEngines.family.meta", {
              kinds: family.kinds.join(", "),
              disk: gibibytes(family.disk_bytes),
              minutes: minutes(family.estimated_seconds),
            })}
          </span>
          {gitRepository !== "" && (
            <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
              <legend className="block text-sm text-mute">
                {t("workerEngines.family.source")}
              </legend>
              <label className="flex min-h-11 items-center gap-2 md:min-h-9">
                <input
                  type="radio"
                  name="engine-source"
                  checked={!useGit}
                  onChange={() => setSource("official")}
                />
                {t("workerEngines.family.sourceOfficial")}
              </label>
              <label className="flex min-h-11 items-center gap-2 md:min-h-9">
                <input
                  type="radio"
                  name="engine-source"
                  checked={useGit}
                  onChange={() => setSource("git")}
                />
                {t("workerEngines.family.sourceGit")}
              </label>
            </fieldset>
          )}
          {useGit ? (
            <>
              <label className="flex flex-col gap-1">
                {t("workerEngines.family.commit")}
                <input
                  type="text"
                  className={`${controlClass} font-mono`}
                  value={commit}
                  maxLength={40}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={commitValue !== "" && !gitValid}
                  aria-describedby="engine-commit-hint"
                  onChange={(e) => setCommit(e.target.value)}
                />
              </label>
              <span id="engine-commit-hint" className="block text-sm text-mute">
                {t("workerEngines.family.commitHint", {
                  repository: gitRepository.replace(/^https:\/\//, ""),
                })}
              </span>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1">
                {t("workerEngines.family.version")}
                <input
                  type="text"
                  className={controlClass}
                  value={version}
                  maxLength={64}
                  spellCheck={false}
                  autoComplete="off"
                  aria-describedby="engine-version-hint"
                  onChange={(e) =>
                    setTyped({ family: family.family, value: e.target.value })
                  }
                />
              </label>
              <span
                id="engine-version-hint"
                className="block text-sm text-mute"
              >
                {t("workerEngines.family.versionHint", {
                  version: family.default_version,
                })}
              </span>
              {family.recent_versions.length > 0 && (
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label={t("workerEngines.family.recent")}
                >
                  <span className="block text-sm text-mute">
                    {t("workerEngines.family.recent")}
                  </span>
                  {family.recent_versions.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={choiceButton}
                      aria-pressed={version.trim() === v}
                      onClick={() =>
                        setTyped({ family: family.family, value: v })
                      }
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-3 border-t border-line pt-3">
        <label className="flex flex-col gap-1">
          {t("workerEngines.scopeOn")}
          <select
            className="snitch-select"
            value={scope}
            onChange={(e) => setScope(e.target.value as "this" | "checked")}
          >
            <option value="this">{t("workerEngines.scopeThis")}</option>
            <option value="checked">
              {t("workerEngines.scopeChecked", { count: checked.length })}
            </option>
          </select>
        </label>
        <div
          className="flex min-w-0 flex-1 basis-52 flex-col gap-1"
          aria-live="polite"
        >
          {ids.length === 0 && (
            <span>{t("workerEngines.family.noWorker")}</span>
          )}
          {ids.length > 0 && useGit && !gitValid && (
            <span>{t("workerEngines.family.commitInvalid")}</span>
          )}
          {ids.length > 0 && !fresh && family && (useGit ? gitValid : true) && (
            <span>{t("workerEngines.family.planLoading")}</span>
          )}
          {fresh?.code && (
            <span className="block text-sm text-bad-fg">
              {fresh.code === "invalid_engine_order"
                ? t("workerEngines.family.invalidVersion")
                : error(fresh.code)}
            </span>
          )}
          {result && (
            <span>
              {t("workerEngines.family.plan", {
                count: result.accepted,
                disk: gibibytes(result.disk_bytes),
                minutes: minutes(result.estimated_seconds),
              })}
            </span>
          )}
          {refusedList.map((w) => (
            <span key={w.worker_id} className="block text-sm text-bad-fg">
              {t("workerEngines.family.refusedWorker", {
                worker: nameOf(w.worker_id),
                reason: error(w.cause_code ?? "unknown"),
              })}
              {w.required_bytes !== undefined &&
                ` (${t("workerEngines.family.refusedDetail", {
                  required: gibibytes(w.required_bytes),
                  available: gibibytes(w.available_bytes ?? 0),
                })})`}
            </span>
          ))}
          {targets.some((w) => !w.connected) && (
            <span className="block text-sm text-mute">
              {t("workerEngines.offlineNote")}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass()}
            disabled={busy}
            onClick={onClose}
          >
            {t("workerEngines.cancel")}
          </button>
          <button
            type="button"
            className={buttonClass("primary")}
            disabled={busy || !family || accepted.length === 0}
            onClick={() =>
              family &&
              void onOrder(
                family.family,
                version.trim(),
                accepted.map((w) => w.worker_id),
                kind,
              )
            }
          >
            {t("workerEngines.install", { count: accepted.length })}
          </button>
        </div>
      </div>
    </Modal>
  );
}
