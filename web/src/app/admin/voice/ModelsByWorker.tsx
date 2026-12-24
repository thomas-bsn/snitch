import { useState } from "react";
import { Clock3, History, Plus, Wifi, WifiOff } from "lucide-react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { EmptyState, ItemList, ItemRow } from "../AdminPage";
import { modelKinds, quietButton, type Catalogue } from "./VoiceModelUI";

type Cell = components["schemas"]["WorkerModelCell"];
export type Row = components["schemas"]["WorkerModelsRow"];
export type Kind = Cell["kind"];

const megabytes = (bytes: number) => Math.round(bytes / 1_000_000);

type Pending =
  | {
      type: "install";
      worker: Row;
      kind: Kind;
      modelId: string;
      /** The model this one replaces on the Worker: a replacement, not a plain installation. */
      replaces?: string;
    }
  | { type: "retry"; worker: Row; kind: Kind; modelId: string }
  | { type: "uninstall"; worker: Row; kind: Kind; modelId: string };

function progress(cell: Cell) {
  if (cell.bytes_total > 0)
    return Math.min(100, (cell.bytes_received / cell.bytes_total) * 100);
  return cell.state === "verifying" ? 100 : 4;
}

/**
 * "Models per Worker" (#265): one block per Worker and one row per type. Snitch orders; the
 * Worker reports what it really holds. Every status has a symbol and a word, never the colour alone.
 */
export function ModelsByWorker({
  catalogue,
  workers,
  selected,
  onSelected,
  onChanged,
  onHistory,
  onInspect,
  onTransition,
}: {
  catalogue: Catalogue;
  workers: Row[];
  selected: string[];
  onSelected: (ids: string[]) => void;
  onChanged: () => void;
  onHistory: (id: string) => void;
  onInspect: (id: string) => void;
  onTransition: (id: string) => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [orderKey, setOrderKey] = useState("");
  const [choice, setChoice] = useState<string>("");
  const [pending, setPending] = useState<Pending>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const headers = mutation(session?.csrf_token);
  const reload = onChanged;
  const labelOf = (id: string) => {
    const model = catalogue.models.find((m) => m.id === id);
    return model?.label || model?.repo || id;
  };
  const options = (kind: Kind, except = "") =>
    catalogue.models.filter(
      (m) => m.kind === kind && m.enabled && m.supported && m.id !== except,
    );
  const replacementOptions = (cell: Cell) =>
    options(cell.kind, cell.model_id).filter(
      (model) => model.id !== cell.replaces_model_id,
    );
  const kindLabel = (kind: Kind) => t(`voiceModels.byWorker.type.${kind}`);

  function itemState(item: Pending) {
    return item.worker.models.find((cell) => cell.model_id === item.modelId)
      ?.state;
  }

  function open(next: Pending) {
    setOrderKey(crypto.randomUUID());
    setFailure(undefined);
    setChoice(next.type === "install" ? next.modelId : "");
    setPending(next);
  }

  async function run(item: Pending) {
    setBusy(true);
    setFailure(undefined);
    try {
      const id = { path: { id: item.worker.worker_id }, header: headers };
      const key = orderKey;
      const modelId =
        item.type === "install" ? choice || item.modelId : item.modelId;
      let result;
      if (item.type === "retry")
        result = await api.POST("/api/admin/workers/{id}/voice-models/retry", {
          params: id,
          body: { model_id: modelId, idempotency_key: key },
        });
      else if (item.type === "install")
        result = await api.POST("/api/admin/workers/{id}/voice-model-orders", {
          params: id,
          body: {
            model_id: modelId,
            idempotency_key: key,
            ...(item.replaces ? { replaces_model_id: item.replaces } : {}),
          },
        });
      else
        result = await api.POST(
          "/api/admin/workers/{id}/voice-model-removals",
          {
            params: id,
            body: { model_id: modelId, idempotency_key: key },
          },
        );
      if (result.error) setFailure(errorCode(result.error) ?? "unknown");
      else {
        setPending(undefined);
        reload();
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  async function cancelReplacement(worker: Row, kind: Kind) {
    setBusy(true);
    setFailure(undefined);
    try {
      const result = await api.DELETE(
        "/api/admin/workers/{id}/voice-model-replacements/{kind}",
        {
          params: {
            path: { id: worker.worker_id, kind },
            header: headers,
          },
        },
      );
      if (result.error) setFailure(errorCode(result.error) ?? "unknown");
      else reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  const modelName = (id: string) => labelOf(id);
  const dialog = pending
    ? (() => {
        const worker = pending.worker.name;
        const model = modelName(
          pending.type === "install"
            ? choice || pending.modelId
            : pending.modelId,
        );
        const gated =
          pending.type === "install" &&
          catalogue.models.find((m) => m.id === (choice || pending.modelId))
            ?.gated;
        switch (pending.type) {
          case "install":
            return {
              danger: false,
              confirm: t("voiceModels.byWorker.confirmAction"),
              title: pending.replaces
                ? t("voiceModels.byWorker.confirmTitle", { model, worker })
                : t("voiceModels.byWorker.confirmTitle", { model, worker }),
              body: (
                <>
                  <p>
                    {t(
                      pending.replaces
                        ? "voiceModels.byWorker.confirmReplaceText"
                        : "voiceModels.byWorker.confirmText",
                      {
                        model,
                        worker,
                        old: pending.replaces
                          ? modelName(pending.replaces)
                          : "",
                      },
                    )}
                  </p>
                  {gated && <p>{t("voiceModels.byWorker.confirmGated")}</p>}
                </>
              ),
            };
          case "retry":
            return {
              danger: false,
              confirm: t("voiceModels.byWorker.confirmAction"),
              title: t("voiceModels.byWorker.confirmTitle", { model, worker }),
              body: (
                <p>
                  {t("voiceModels.byWorker.confirmText", { model, worker })}
                </p>
              ),
            };
          case "uninstall":
            return {
              danger: true,
              confirm: t("voiceModels.byWorker.uninstallAction"),
              title: t("voiceModels.byWorker.uninstallTitle", {
                model,
                worker,
              }),
              body: (
                <>
                  <p>
                    {t("voiceModels.byWorker.uninstallText", { model, worker })}
                  </p>
                  {itemState(pending) === "ready" && (
                    <p className="font-medium text-ink">
                      {t("voiceModels.byWorker.uninstallNoActive", { worker })}
                    </p>
                  )}
                </>
              ),
            };
        }
      })()
    : undefined;
  const installPick =
    pending?.type === "install" ? options(pending.kind, pending.replaces) : [];

  function actions(worker: Row, kind: Kind, cell: Cell | undefined) {
    if (!cell || cell.state === "not_installed")
      return (
        options(kind).length > 0 && (
          <button
            type="button"
            className={quietButton}
            disabled={busy}
            aria-label={t("voiceModels.byWorker.chooseFor", {
              worker: worker.name,
              type: kindLabel(kind),
            })}
            onClick={() =>
              open({
                type: "install",
                worker,
                kind,
                modelId: options(kind)[0].id,
              })
            }
          >
            {t("voiceModels.byWorker.choosePrompt")}
            <Plus size={14} aria-hidden />
          </button>
        )
      );
    const replacements = replacementOptions(cell);
    return (
      <>
        {(cell.state === "failed" || cell.blocked) && (
          <button
            type="button"
            className={buttonClass()}
            disabled={busy}
            onClick={() =>
              open({ type: "retry", worker, kind, modelId: cell.model_id })
            }
          >
            {t("voiceModels.byWorker.retry")}
          </button>
        )}
        {cell.replaces_model_id &&
          cell.replacement_phase === "preparing" &&
          ["requested", "failed"].includes(cell.state) && (
            <button
              type="button"
              className={quietButton}
              disabled={busy}
              onClick={() => void cancelReplacement(worker, kind)}
            >
              {t("voiceModels.byWorker.cancelReplacement")}
            </button>
          )}
        {((cell.state === "ready" && !cell.replaces_model_id) ||
          (cell.state === "failed" &&
            (!cell.replaces_model_id ||
              cell.replacement_phase === "preparing"))) && (
          <>
            {/* A separation model is never switched in place: no job of the library uses it. */}
            {kind !== "separation" && replacements.length > 0 && (
              <button
                type="button"
                className={quietButton}
                disabled={busy}
                onClick={() =>
                  kind === "fingerprint" &&
                  (cell.state === "ready" || cell.replaces_model_id)
                    ? onTransition(replacements[0].id)
                    : open({
                        type: "install",
                        worker,
                        kind,
                        replaces:
                          cell.replaces_model_id ||
                          (cell.state === "ready" ? cell.model_id : undefined),
                        modelId: replacements[0].id,
                      })
                }
              >
                {t("voiceModels.byWorker.replace")}
              </button>
            )}
            <button
              type="button"
              className={quietButton}
              disabled={busy || cell.waiting_for_jobs}
              onClick={() =>
                open({
                  type: "uninstall",
                  worker,
                  kind,
                  modelId: cell.model_id,
                })
              }
            >
              {t("voiceModels.byWorker.uninstall")}
            </button>
          </>
        )}
        {!["ready", "failed"].includes(cell.state) && (
          <button
            type="button"
            className={quietButton}
            onClick={() => onHistory(worker.worker_id)}
          >
            {t("voiceModels.byWorker.viewOrder")}
          </button>
        )}
      </>
    );
  }

  const status = (cell: Cell | undefined) => {
    const state = cell?.state ?? "not_installed";
    const label = t(`voiceModels.state.${state}`);
    if (state === "ready") return <StatusPill tone="ok">{label}</StatusPill>;
    if (state === "failed") return <StatusPill tone="bad">{label}</StatusPill>;
    if (state === "not_installed")
      return <StatusPill tone="idle">{label}</StatusPill>;
    return (
      <StatusPill tone="busy" icon={Clock3}>
        {label}
      </StatusPill>
    );
  };

  return (
    <>
      {failure && !pending && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {workers.length === 0 ? (
        <EmptyState>{t("voiceWorkspace.noWorkers")}</EmptyState>
      ) : (
        <ul role="list" className="flex list-none flex-col gap-4">
          {workers.map((worker) => (
            <li
              key={worker.worker_id}
              className="rounded-lg border border-line px-4 py-2"
            >
              <div className="flex flex-wrap items-center gap-x-3">
                <label className="-ml-3 flex size-11 items-center justify-center">
                  <input
                    type="checkbox"
                    className="size-4"
                    aria-label={t("voiceWorkspace.selectWorker", {
                      worker: worker.name,
                    })}
                    checked={selected.includes(worker.worker_id)}
                    onChange={(e) =>
                      onSelected(
                        e.target.checked
                          ? [...selected, worker.worker_id]
                          : selected.filter((id) => id !== worker.worker_id),
                      )
                    }
                  />
                </label>
                <h4 className="-ml-3 min-w-0 font-semibold break-words">
                  {worker.name}
                </h4>
                {worker.connected ? (
                  <StatusPill tone="ok" icon={Wifi}>
                    {t("voiceWorkspace.online")}
                  </StatusPill>
                ) : (
                  <StatusPill tone="idle" icon={WifiOff}>
                    {t("voiceWorkspace.offline")}
                  </StatusPill>
                )}
                <button
                  type="button"
                  className="-mr-2 ml-auto inline-flex size-11 items-center justify-center rounded-lg text-mute hover:bg-side hover:text-ink"
                  aria-label={t("voiceModels.byWorker.historyOf", {
                    worker: worker.name,
                  })}
                  onClick={() => onHistory(worker.worker_id)}
                >
                  <History size={18} aria-hidden />
                </button>
              </div>
              <ItemList
                label={t("voiceModels.byWorker.modelsOf", {
                  worker: worker.name,
                })}
              >
                {modelKinds.map((kind) => {
                  const cell = worker.models.find((m) => m.kind === kind);
                  return (
                    <ItemRow
                      key={kind}
                      name={kindLabel(kind)}
                      meta={
                        cell &&
                        cell.state !== "not_installed" && (
                          <ModelState
                            cell={cell}
                            active={catalogue.models.some(
                              (m) => m.id === cell.model_id && m.active,
                            )}
                            modelName={modelName}
                            onInspect={onInspect}
                          />
                        )
                      }
                      status={status(cell)}
                      action={
                        <div className="-mx-2 flex flex-wrap items-center gap-x-1">
                          {actions(worker, kind, cell)}
                        </div>
                      }
                    />
                  );
                })}
              </ItemList>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={pending !== undefined}
        onOpenChange={(next) => !next && setPending(undefined)}
        title={dialog?.title ?? ""}
        cancelLabel={t("voiceModels.byWorker.cancelDialog")}
        confirmLabel={dialog?.confirm ?? ""}
        danger={dialog?.danger}
        busy={busy}
        onConfirm={() => pending && void run(pending)}
      >
        {pending?.type === "install" && installPick.length > 0 && (
          <label className="flex flex-col gap-1 text-sm text-ink">
            {pending.replaces
              ? t("voiceModels.byWorker.replaceWith", {
                  worker: pending.worker.name,
                })
              : t("voiceModels.byWorker.chooseTitle", {
                  worker: pending.worker.name,
                  type: kindLabel(pending.kind),
                })}
            <select
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
              className="snitch-select"
            >
              {installPick.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label || m.repo}
                </option>
              ))}
            </select>
          </label>
        )}
        {dialog?.body}
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      </ConfirmDialog>
    </>
  );
}

/** The model a Worker holds for one type: which one, its size, and what is happening to it. */
function ModelState({
  cell,
  active,
  modelName,
  onInspect,
}: {
  cell: Cell;
  active: boolean;
  modelName: (id: string) => string;
  onInspect: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <button
        type="button"
        className="flex min-h-11 items-center text-left break-all text-accent-ink hover:underline md:min-h-0"
        onClick={() => onInspect(cell.model_id)}
      >
        {cell.label || cell.repo}
      </button>
      <p className="text-sm">
        {[
          ...(cell.state === "ready"
            ? [
                t(
                  active
                    ? "voiceWorkspace.production"
                    : "voiceWorkspace.reserve",
                ),
              ]
            : []),
          cell.revision
            ? cell.revision.slice(0, 7)
            : t("voiceWorkspace.unknown"),
          t("voiceModels.byWorker.volume", {
            size: megabytes(cell.occupied_bytes || cell.bytes_total),
          }),
        ].join(" · ")}
      </p>
      {["downloading", "verifying"].includes(cell.state) && (
        <progress
          className="h-1.5 w-full max-w-60 accent-accent-solid"
          value={progress(cell)}
          max={100}
          aria-label={t(`voiceModels.state.${cell.state}`)}
        />
      )}
      {cell.state === "downloading" && cell.bytes_total > 0 && (
        <p className="text-sm">
          {t("voiceModels.progress", {
            received: megabytes(cell.bytes_received),
            total: megabytes(cell.bytes_total),
          })}
        </p>
      )}
      {cell.replaces_model_id && cell.state !== "removing" && (
        <p>
          {t("voiceModels.byWorker.replacing", {
            model: modelName(cell.replaces_model_id),
          })}
        </p>
      )}
      {cell.state === "removing" && (
        <p>
          {cell.replaces_model_id
            ? t("voiceModels.byWorker.removingOld", {
                model: modelName(cell.replaces_model_id),
              })
            : t("voiceModels.byWorker.removingStandalone")}
        </p>
      )}
      {cell.waiting_for_jobs && <p>{t("voiceModels.byWorker.waitingJobs")}</p>}
      {cell.blocked && (
        <p role="status" className="text-warn-fg">
          {t(`voiceModels.blocked.${cell.blocked}`)}
        </p>
      )}
      {cell.state === "failed" && cell.cause_code && (
        <p role="alert" className="text-bad-fg">
          {t(`voiceModels.cause.${cell.cause_code}`)}
        </p>
      )}
    </>
  );
}
