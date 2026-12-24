import { useEffect, useState } from "react";
import { api, errorCode } from "../../api/client";
import { ErrorAlert } from "../../components/Alert";
import { Modal } from "../../components/Modal";
import { useI18n } from "../../i18n";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import type { components } from "../../../api.gen";
import type { EngineEntry, EngineWorker } from "./engineOrders";

type Preview = components["schemas"]["EngineUninstallPreview"];

type Props = {
  worker: EngineWorker;
  entry: EngineEntry;
  busy: boolean;
  onClose: () => void;
  /** The key is fixed for the life of the dialog: a double click records one removal. */
  onConfirm: (idempotencyKey: string) => Promise<void>;
};

/**
 * What Uninstall shows before anything is ordered: the models bound to the release, the jobs still using them and
 * the fingerprint transitions that hold them. Nothing is removed from here except the one release shown.
 */
export function WorkerEngineUninstall({
  worker,
  entry,
  busy,
  onClose,
  onConfirm,
}: Props) {
  const { t, error } = useI18n();
  const [key] = useState(() => crypto.randomUUID());
  const [preview, setPreview] = useState<Preview>();
  const [failure, setFailure] = useState<string>();
  useEffect(() => {
    let cancelled = false;
    api
      .GET("/api/admin/voice-engines/uninstall-preview", {
        params: {
          query: { worker_id: worker.worker_id, digest: entry.digest },
        },
      })
      .then(({ data, error: problem }) => {
        if (cancelled) return;
        if (data) setPreview(data);
        else setFailure(errorCode(problem) ?? "unknown");
      })
      .catch(() => !cancelled && setFailure("unavailable"));
    return () => {
      cancelled = true;
    };
  }, [worker.worker_id, entry.digest]);

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !busy && onClose()}
      title={t("workerEngines.uninstall.title", {
        engine: `${entry.engine} ${entry.version}`,
        worker: worker.name,
      })}
      closeLabel={t("voiceModels.byWorker.close")}
    >
      <p className="text-mute">{t("workerEngines.uninstall.lead")}</p>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {!preview && !failure && (
        <p role="status">{t("workerEngines.uninstall.checking")}</p>
      )}
      {preview && (
        <div aria-live="polite" className="flex flex-col gap-2">
          {preview.blockers.models.length > 0 && (
            <>
              <h4 className="font-semibold">
                {t("workerEngines.uninstall.models")}
              </h4>
              <ul className="mt-1 flex flex-col gap-2">
                {preview.blockers.models.map((m) => (
                  <li
                    key={m.model_id}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span className="font-medium">{m.label}</span> ({m.kind})
                    <StatusPill tone="warn">
                      {t(`workerEngines.uninstall.role.${m.role}`)}
                    </StatusPill>
                    {m.busy && (
                      <StatusPill tone="warn">
                        {t("workerEngines.uninstall.busy")}
                      </StatusPill>
                    )}
                    {m.in_transition && (
                      <StatusPill tone="warn">
                        {t("workerEngines.uninstall.transition")}
                      </StatusPill>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {preview.blockers.open_order && (
            <p className="block text-sm text-warn-fg">
              {t("workerEngines.uninstall.openOrder")}
            </p>
          )}
          <p className={preview.removable ? "text-mute" : "text-warn-fg"}>
            {t(
              preview.removable
                ? "workerEngines.uninstall.removable"
                : "workerEngines.uninstall.blocked",
            )}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-end gap-3 border-t border-line pt-3">
        <button type="button" className={buttonClass()} onClick={onClose}>
          {t("workerEngines.cancel")}
        </button>
        <button
          type="button"
          className={buttonClass("primary")}
          disabled={busy || !preview?.removable}
          onClick={() => void onConfirm(key)}
        >
          {t("workerEngines.uninstall.confirm")}
        </button>
      </div>
    </Modal>
  );
}
