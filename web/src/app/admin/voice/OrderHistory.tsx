import { useEffect, useState } from "react";
import { Clock3, LoaderCircle, type LucideIcon } from "lucide-react";
import type { components } from "../../../api.gen";
import { api, errorCode } from "../../api/client";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { AdminSection, EmptyState, ItemList, ItemRow } from "../AdminPage";
import { useFormatDate } from "../format";

type Item = components["schemas"]["VoiceModelOrderHistoryItem"];
type Row = components["schemas"]["WorkerModelsRow"];
const statuses: Record<Item["status"], { tone: PillTone; icon?: LucideIcon }> =
  {
    pending: { tone: "busy", icon: Clock3 },
    acknowledged: { tone: "busy", icon: LoaderCircle },
    done: { tone: "ok" },
    failed: { tone: "bad" },
    refused: { tone: "bad" },
    cancelled: { tone: "idle" },
  };

/** History is fetched per Worker by the existing contract, in parallel, with partial failures visible. */
export function OrderHistory({
  workers,
  workerId,
  onWorkerChange,
}: {
  workers: Row[];
  workerId: string;
  onWorkerChange: (id: string) => void;
}) {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const [state, setState] = useState<{
    orders: (Item & { workerId: string; workerName: string })[];
    failures: string[];
  }>();
  const [version, setVersion] = useState(0);
  const revision = workers
    .map(
      (w) =>
        `${w.worker_id}:${w.name}:${w.models.map((m) => `${m.order_id}:${m.state}`).join(",")}`,
    )
    .join("|");
  useEffect(() => {
    let current = true;
    void Promise.all(
      workers.map(async (worker) => {
        try {
          const result = await api.GET(
            "/api/admin/workers/{id}/voice-model-orders",
            { params: { path: { id: worker.worker_id } } },
          );
          return result.data
            ? {
                orders: result.data.orders.map((o) => ({
                  ...o,
                  workerId: worker.worker_id,
                  workerName: worker.name,
                })),
                failure: "",
              }
            : {
                orders: [],
                failure: `${worker.name}: ${error(errorCode(result.error) ?? "unknown")}`,
              };
        } catch {
          return {
            orders: [],
            failure: `${worker.name}: ${error("unavailable")}`,
          };
        }
      }),
    ).then((results) => {
      if (!current) return;
      const orders = results
        .flatMap((r) => r.orders)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      setState({
        orders,
        failures: results.filter((r) => r.failure).map((r) => r.failure),
      });
    });
    return () => {
      current = false;
    };
    // Reload on membership changes; polling keeps pending orders current without resetting filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision, version, error]);
  const active = state?.orders.some(
    (o) => o.status === "pending" || o.status === "acknowledged",
  );
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setVersion((n) => n + 1), 3000);
    return () => window.clearInterval(timer);
  }, [active]);
  const visible = state?.orders.filter(
    (o) => !workerId || o.workerId === workerId,
  );
  return (
    <AdminSection
      title={t("voiceModels.byWorker.historyTitle")}
      action={
        <button
          type="button"
          className={buttonClass()}
          onClick={() => setVersion((n) => n + 1)}
        >
          {t("voiceWorkspace.refresh")}
        </button>
      }
    >
      <label className="flex max-w-sm flex-col gap-1">
        <span className="font-medium">
          {t("voiceModels.byWorker.historyWorker")}
        </span>
        <select
          value={workerId}
          onChange={(e) => onWorkerChange(e.target.value)}
          className="snitch-select"
        >
          <option value="">{t("voiceWorkspace.allWorkers")}</option>
          {workers.map((w) => (
            <option key={w.worker_id} value={w.worker_id}>
              {w.name}
            </option>
          ))}
        </select>
      </label>
      {!state && (
        <p role="status" className="text-mute">
          {t("app.loading")}
        </p>
      )}
      {state?.failures.map((failure) => (
        <ErrorAlert key={failure}>{failure}</ErrorAlert>
      ))}
      {visible?.length === 0 && (
        <EmptyState>{t("voiceWorkspace.noOrders")}</EmptyState>
      )}
      {!!visible?.length && (
        <ItemList label={t("voiceModels.byWorker.historyTitle")}>
          {visible.map((o) => (
            <ItemRow
              key={o.order_id}
              name={`${t(`voiceModels.byWorker.historyAction.${o.action}`)} · ${o.label || o.repo}`}
              meta={
                <>
                  <p>
                    {o.workerName} ·{" "}
                    {t("voiceModels.byWorker.historyBy", {
                      author: o.author_name,
                    })}{" "}
                    ·{" "}
                    <time dateTime={o.created_at}>
                      {formatDate(o.created_at)}
                    </time>
                  </p>
                  <p className="text-sm">
                    {o.revision.slice(0, 7)} ·{" "}
                    {t("voiceWorkspace.orderId", {
                      id: o.order_id.slice(0, 8),
                    })}
                  </p>
                  {o.cause_code && (
                    <p className="text-bad-fg">
                      {t(`voiceModels.cause.${o.cause_code as "disk_full"}`)}
                    </p>
                  )}
                </>
              }
              status={
                <StatusPill
                  tone={statuses[o.status].tone}
                  icon={statuses[o.status].icon}
                >
                  {t(`voiceModels.byWorker.historyStatus.${o.status}`)}
                </StatusPill>
              }
            />
          ))}
        </ItemList>
      )}
    </AdminSection>
  );
}
