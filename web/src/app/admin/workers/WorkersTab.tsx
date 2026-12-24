import { Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { useLoaded } from "../../api/loaded";
import { useEventStream } from "../../api/useEventStream";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import {
  AdminPage,
  DiagnosticNotice,
  EmptyState,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";
import { useFormatDate } from "../format";
import { WorkerCreateForm } from "./WorkerCreateForm";
import { WorkerDetailPage } from "./WorkerDetailPage";
import { fetchWorkers, type Worker, type WorkerPage } from "./workersApi";
import {
  installStatus,
  workerAttention,
  workerModelSummary,
  workerStatus,
} from "./workerView";

/** The Workers screen of the administration: the list, the creation form and a Worker's page. */
export function WorkersTab() {
  const { id } = useParams();
  if (id === "new") return <CreateWorker />;
  // Another Worker starts afresh: nothing of the one before stays, its single-use command least of all.
  if (id) return <WorkerDetailPage key={id} id={id} />;
  return <WorkersList />;
}

function CreateWorker() {
  const { t } = useI18n();
  const navigate = useNavigate();
  return (
    <AdminPage
      title={t("workers.create.title")}
      lead={t("workers.create.lead")}
      back={{ to: "/admin/workers", label: t("workers.detail.back") }}
    >
      <WorkerCreateForm
        onDone={(worker) => navigate(`/admin/workers/${worker.id}`)}
        secondaryAction={
          <Link to="/admin/workers" className={buttonClass("secondary")}>
            {t("workers.create.cancel")}
          </Link>
        }
      />
    </AdminPage>
  );
}

function WorkersList() {
  const { t } = useI18n();
  const { state, set, reload } = useLoaded(fetchWorkers);
  // Live: the list is redrawn from each change of the stream; the reload is the fallback.
  useEventStream<WorkerPage>("/api/admin/workers/events", set, reload);

  return (
    <AdminPage
      title={t("workers.title")}
      lead={t("workers.lead")}
      action={
        <Link to="/admin/workers/new" className={buttonClass("primary")}>
          <Plus aria-hidden="true" className="size-4" />
          {t("workers.add")}
        </Link>
      }
    >
      <Loaded state={state} loading={t("workers.loading")} onRetry={reload}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState>{t("workers.empty")}</EmptyState>
          ) : (
            <>
              <WorkersDiagnosis workers={items} />
              <ItemList label={t("workers.title")}>
                {items.map((worker) => (
                  <WorkerRow key={worker.id} worker={worker} />
                ))}
              </ItemList>
            </>
          )
        }
      </Loaded>
    </AdminPage>
  );
}

/** The machines to look at, each with its reason. */
function WorkersDiagnosis({ workers }: { workers: Worker[] }) {
  const { t } = useI18n();
  const formatDate = useFormatDate();
  const found = workers.flatMap((worker) => {
    const reason = workerAttention(worker);
    return reason ? [{ worker, reason }] : [];
  });
  if (found.length === 0) return null;
  return (
    <DiagnosticNotice
      tone={found.every(({ reason }) => reason === "offline") ? "warn" : "bad"}
    >
      {found.map(({ worker, reason }) => (
        <p key={worker.id}>
          {t(`workers.attention.${reason}`, {
            name: worker.name,
            date: worker.last_seen_at ? formatDate(worker.last_seen_at) : "",
          })}
        </p>
      ))}
    </DiagnosticNotice>
  );
}

function WorkerRow({ worker }: { worker: Worker }) {
  const { t } = useI18n();
  const formatDate = useFormatDate();
  const { tone, label } = workerStatus(worker);
  const reason = workerAttention(worker);
  const diagnose = reason === "offline" || reason === "claimStalled";
  // Installed and reachable are two different things: both are said (#263).
  const facts = [
    worker.revoked_at
      ? t("workers.revokedOn", { date: formatDate(worker.revoked_at) })
      : t("admin.fact", {
          label: t("workers.install.column"),
          value: t(
            worker.install
              ? installStatus(worker.install).label
              : "workers.notDeclared",
          ),
        }),
    t("admin.fact", {
      label: t("workers.columns.lastPulse"),
      value: worker.last_seen_at
        ? formatDate(worker.last_seen_at)
        : t("workers.never"),
    }),
  ];
  const models = workerModelSummary(worker.models);
  return (
    <ItemRow
      name={worker.name}
      meta={
        <>
          <p>{facts.join(" · ")}</p>
          {models.length > 0 && <p>{models.join(" · ")}</p>}
        </>
      }
      status={<StatusPill tone={tone}>{t(label)}</StatusPill>}
      action={
        <Link
          to={`/admin/workers/${worker.id}`}
          state={{ diagnose }}
          aria-label={t(diagnose ? "workers.diagnose" : "workers.open", {
            name: worker.name,
          })}
          className={buttonClass("secondary")}
        >
          {t(diagnose ? "workers.diagnoseShort" : "workers.openShort")}
        </Link>
      }
    />
  );
}
