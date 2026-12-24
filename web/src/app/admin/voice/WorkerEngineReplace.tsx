import { useState } from "react";
import { ErrorAlert } from "../../components/Alert";
import { Modal } from "../../components/Modal";
import { useI18n } from "../../i18n";
import { buttonClass } from "../../components/buttons";
import { controlClass, EmptyState } from "../AdminPage";
import { WorkerHardware } from "./WorkerHardware";
import {
  engineTargets,
  planOrders,
  refusalFor,
  resourceVerdict,
  type EngineEntry,
  type EngineWorker,
  type Release,
} from "./engineOrders";

type Props = {
  /** A failed installation being replaced: only the other releases of the same engine are offered. */
  replacing?: EngineEntry;
  worker: EngineWorker;
  workers: EngineWorker[];
  checked: string[];
  releases: Release[];
  registryError?: string;
  busy: boolean;
  onClose: () => void;
  onOrder: (
    items: { worker: EngineWorker; release: Release }[],
  ) => Promise<void>;
};

const mebibytes = (bytes: number) => Math.ceil(bytes / 1024 ** 2);

/** The registry of approved releases, seen from one Worker. Nothing starts before the confirmation. */
export function WorkerEngineReplace({
  replacing,
  worker,
  workers,
  checked,
  releases,
  registryError,
  busy,
  onClose,
  onOrder,
}: Props) {
  const { t, error } = useI18n();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [scope, setScope] = useState<"this" | "checked">("this");
  const shown = releases
    .filter(
      (r) =>
        !replacing ||
        (r.manifest.engine === replacing.engine &&
          r.digest !== replacing.digest),
    )
    .filter((r) =>
      `${r.manifest.engine} ${r.manifest.version}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(a.revoked) - Number(b.revoked) ||
        a.manifest.engine.localeCompare(b.manifest.engine),
    );
  const targets = engineTargets(workers, worker, checked, scope);
  const plan = planOrders(
    targets,
    releases.filter((r) => picked.includes(r.digest)),
  );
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
          : t("workerEngines.addLead")}
      </p>
      <WorkerHardware worker={worker} />
      {registryError && <ErrorAlert>{error(registryError)}</ErrorAlert>}
      <input
        type="search"
        className={controlClass}
        value={query}
        placeholder={t("workerEngines.addSearch")}
        aria-label={t("workerEngines.addSearch")}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="flex flex-col gap-2">
        {shown.length === 0 && (
          <EmptyState>{t("workerEngines.registryEmpty")}</EmptyState>
        )}
        {shown.map((r) => {
          const refusal = refusalFor(r, worker);
          const m = r.manifest;
          const verdict = refusal
            ? resourceVerdict(m, worker, worker.disk_reserved_bytes)
            : undefined;
          return (
            <label
              key={r.digest}
              className={`flex min-h-11 items-start gap-3 border-b border-line py-2.5 last:border-0 ${refusal ? "text-mute" : ""}`}
            >
              <input
                type="checkbox"
                className="mt-1 size-4 shrink-0"
                disabled={!!refusal}
                checked={picked.includes(r.digest)}
                onChange={(e) =>
                  setPicked((p) =>
                    e.target.checked
                      ? [...p, r.digest]
                      : p.filter((d) => d !== r.digest),
                  )
                }
              />
              <div className="min-w-0 flex-1">
                <span className="font-medium">
                  {m.engine} · {m.version}
                </span>
                <span className="block text-sm text-mute">
                  {t("workerEngines.constraints", {
                    kind: m.kind,
                    disk: mebibytes(m.disk_bytes),
                    vram: mebibytes(m.vram_bytes),
                    cuda: m.cuda,
                  })}
                </span>
                {refusal && (
                  <span className="block text-sm text-bad-fg">
                    {t(`workerEngines.refusal.${refusal}`)}
                    {verdict?.required !== undefined &&
                      ` : ${t("workerEngines.refusalDetail", {
                        required: mebibytes(verdict.required),
                        available: mebibytes(verdict.available ?? 0),
                      })}`}
                  </span>
                )}
                {verdict?.cause === "cuda_incompatible" && (
                  <span className="block text-sm text-mute">
                    {t("workerEngines.refusalCuda")}
                  </span>
                )}
              </div>
            </label>
          );
        })}
      </div>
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
          <span>
            {t("workerEngines.plan", {
              count: plan.accepted.length,
              disk: mebibytes(plan.disk),
            })}
          </span>
          {plan.refusals.map(([reason, n]) => (
            <span key={reason} className="block text-sm text-bad-fg">
              {t("workerEngines.refused", {
                count: n,
                reason: t(`workerEngines.refusal.${reason}`),
              })}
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
            disabled={busy || plan.accepted.length === 0}
            onClick={() => void onOrder(plan.accepted)}
          >
            {t("workerEngines.install", { count: plan.accepted.length })}
          </button>
        </div>
      </div>
    </Modal>
  );
}
