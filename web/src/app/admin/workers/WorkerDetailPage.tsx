import { LoaderCircle, RotateCcw } from "lucide-react";
import { useCallback, useState, type ComponentProps } from "react";
import { Link, useNavigate } from "react-router";
import { useLoaded } from "../../api/loaded";
import { useEventStream } from "../../api/useEventStream";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import {
  AdminPage,
  AdminSection,
  AdvancedSettings,
  DiagnosticNotice,
  Fact,
  Facts,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";
import { useFormatDate } from "../format";
import { DeploymentFiles } from "./DeploymentFiles";
import { InstallFailure, InstallProgress } from "./InstallProgress";
import { InstallGuide } from "./InstallGuide";
import { WorkerControlPanel } from "./WorkerControlPanel";
import { WorkerLogsPanel } from "./WorkerLogsPanel";
import { CommandLine, OfflineDiagnostics } from "./OfflineDiagnostics";
import {
  fetchWorker,
  useWorkerActions,
  type WorkerDetail,
  type WorkerRegistration,
} from "./workersApi";
import {
  ROLES,
  declaredModelText,
  restartCommands,
  workerAttention,
  workerStatus,
} from "./workerView";

const DELETE_WORD = "DELETE";

const OUTCOMES: Record<
  WorkerDetail["recent_tasks"][number]["outcome"],
  Pick<ComponentProps<typeof StatusPill>, "tone" | "icon">
> = {
  started: { tone: "busy", icon: LoaderCircle },
  completed: { tone: "ok" },
  retry: { tone: "warn", icon: RotateCcw },
  failed: { tone: "bad" },
};

/** The page of one Worker: state, activity, declared models, deployment files, token, revocation. */
export function WorkerDetailPage({ id }: { id: string }) {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const actions = useWorkerActions();
  const navigate = useNavigate();
  const load = useCallback(() => fetchWorker(id), [id]);
  const { state, reload, set } = useLoaded(load);
  // Live: the page follows the stream; the reload is the fallback while the stream is down.
  useEventStream<WorkerDetail>(`/api/admin/workers/${id}/events`, set, reload);
  const [confirm, setConfirm] = useState<"token" | "delete" | null>(null);
  // Deleting is irreversible and the machine is not told: the Administrator types the word to go on.
  const [typed, setTyped] = useState("");
  const [allowInsecure, setAllowInsecure] = useState(false);
  const insecure = window.location.protocol !== "https:";
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  // Shown once: the replacement identity and its single-use command, dropped when the page is left.
  const [fresh, setFresh] = useState<WorkerRegistration>();

  const back = { to: "/admin/workers", label: t("workers.detail.back") };
  if (state.status !== "ready") {
    return (
      <AdminPage title={t("workers.title")} back={back}>
        {state.status === "failed" && state.code === "worker_not_found" ? (
          <ErrorAlert>{t("workers.detail.notFound")}</ErrorAlert>
        ) : (
          <Loaded state={state} loading={t("workers.loading")} onRetry={reload}>
            {() => null}
          </Loaded>
        )}
      </AdminPage>
    );
  }
  const worker = state.value;
  const { tone, label } = workerStatus(worker);
  const revoked = worker.revoked_at !== null;
  const stalled = !revoked && worker.connected && !!worker.claim_stalled;
  const attention = workerAttention(worker);
  // The local launcher exists only once the installation reached its first pulse.
  const installed =
    worker.install?.state === "connected" ||
    worker.install?.state === "voice_ready";

  async function renew() {
    setBusy(true);
    setFailure(undefined);
    const result = await actions.renewToken(id, insecure && allowInsecure);
    setBusy(false);
    setConfirm(null);
    if (result.ok) {
      setFresh(result.value);
      reload();
    } else setFailure(result.code);
  }

  async function remove() {
    setBusy(true);
    setFailure(undefined);
    const result = await actions.remove(id);
    setBusy(false);
    setConfirm(null);
    if (result.ok) navigate("/admin/workers");
    else setFailure(result.code);
  }

  return (
    <AdminPage
      title={worker.name}
      status={<StatusPill tone={tone}>{t(label)}</StatusPill>}
      back={back}
    >
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {revoked && worker.revoked_at && (
        <DiagnosticNotice tone="bad">
          <p>
            {t("workers.detail.revokedNotice", {
              date: formatDate(worker.revoked_at),
            })}
          </p>
          {worker.revoke_reason && (
            <p>
              {t("workers.detail.revokedReason", {
                reason: worker.revoke_reason,
              })}
            </p>
          )}
          <p>
            {worker.revocation_acknowledged_at
              ? t("workers.detail.cleanupDone", {
                  date: formatDate(worker.revocation_acknowledged_at),
                })
              : t("workers.detail.cleanupPending")}
          </p>
        </DiagnosticNotice>
      )}

      {attention === "installFailed" && worker.install && (
        <InstallFailure install={worker.install} />
      )}
      {(stalled || attention === "offline") && (
        <DiagnosticNotice tone={stalled ? "bad" : "warn"}>
          <p>
            {t(
              stalled
                ? "workers.diagnostics.claimStalledLead"
                : "workers.diagnostics.offlineLead",
            )}
          </p>
        </DiagnosticNotice>
      )}

      <OfflineDiagnostics worker={worker} />

      {worker.install && (
        <AdminSection title={t("workers.install.title")}>
          <InstallProgress
            install={worker.install}
            transcriptionConfig={worker.transcription_config}
            createdAt={worker.created_at}
          />
        </AdminSection>
      )}

      <AdminSection title={t("workers.detail.activity")}>
        <p className="text-sm text-mute">{t("workers.connection.hint")}</p>
        <Facts>
          <Fact label={t("workers.detail.lastPulse")}>
            {worker.last_seen_at
              ? formatDate(worker.last_seen_at)
              : t("workers.never")}
          </Fact>
          <Fact label={t("workers.detail.concurrency")}>
            {t("workers.detail.concurrencyValue", {
              count: worker.max_concurrency,
            })}
          </Fact>
          <Fact label={t("workers.detail.created")}>
            {formatDate(worker.created_at)}
          </Fact>
        </Facts>
      </AdminSection>

      {!revoked && (
        <AdminSection title={t("workers.control.title")}>
          <WorkerControlPanel
            key={id}
            id={id}
            managedRestart={worker.managed_restart ?? false}
          />
        </AdminSection>
      )}

      {!revoked && (
        <AdminSection title={t("workers.logs.title")}>
          <WorkerLogsPanel key={id} id={id} />
        </AdminSection>
      )}

      <AdminSection title={t("workers.detail.recentTasks")}>
        {worker.recent_tasks.length === 0 ? (
          <p className="text-mute">{t("workers.detail.noTasks")}</p>
        ) : (
          <ItemList label={t("workers.detail.recentTasks")}>
            {worker.recent_tasks.map((task) => (
              <ItemRow
                key={task.job_id}
                name={t(`workers.detail.taskKinds.${task.kind}`)}
                meta={[
                  `${t("workers.detail.clip")} #${task.clip_id}`,
                  formatDate(task.at),
                  ...(task.error_code ? [task.error_code] : []),
                ].join(" · ")}
                status={
                  <StatusPill {...OUTCOMES[task.outcome]}>
                    {t(`workers.detail.outcomes.${task.outcome}`)}
                  </StatusPill>
                }
              />
            ))}
          </ItemList>
        )}
      </AdminSection>

      <AdminSection title={t("workers.detail.models")}>
        <Facts>
          {ROLES.map((role) => (
            <Fact key={role} label={t(`workers.models.${role}`)}>
              {declaredModelText(worker.models, role) ??
                t("workers.notDeclared")}
            </Fact>
          ))}
        </Facts>
      </AdminSection>

      <AdminSection title={t("workers.machine.title")}>
        <Facts>
          <Fact label={t("workers.machine.name")}>
            {worker.machine?.name || t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.system")}>
            {worker.machine?.system || t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.processor")}>
            {worker.machine?.processor || t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.memory")}>
            {worker.machine?.memory_bytes
              ? `${(worker.machine.memory_bytes / 1024 ** 3).toFixed(1)} GiB`
              : t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.gpu")}>
            {worker.machine?.gpu_name || t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.gpuMemory")}>
            {worker.machine?.gpu_memory_bytes
              ? `${(worker.machine.gpu_memory_bytes / 1024 ** 3).toFixed(1)} GiB`
              : t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.driver")}>
            {worker.machine?.gpu_driver || t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.version")}>
            {worker.machine?.worker_version || t("workers.notDeclared")}
          </Fact>
          <Fact label={t("workers.machine.address")}>
            {worker.remote_address || t("workers.notDeclared")}
          </Fact>
        </Facts>
        <p className="text-sm text-mute">{t("workers.machine.systemHint")}</p>
      </AdminSection>

      {fresh && (
        <AdminSection title={t("workers.detail.replacedTitle")}>
          <DiagnosticNotice tone="warn">
            <p>{t("workers.detail.newToken")}</p>
          </DiagnosticNotice>
          {!fresh.install_command && (
            <ErrorAlert>{t("workers.create.insecureUnavailable")}</ErrorAlert>
          )}
          <InstallGuide />
          <textarea
            readOnly
            aria-label={t("workers.create.installCommand")}
            value={fresh.install_command ?? ""}
            rows={4}
            className="w-full resize-y rounded-lg border border-line-strong bg-side p-3 font-mono text-xs text-ink"
          />
          <Link
            to={`/admin/workers/${fresh.id}`}
            className="text-accent-ink underline"
          >
            {t("workers.detail.openReplacement")}
          </Link>
        </AdminSection>
      )}

      {!revoked && (
        <AdminSection title={t("workers.detail.oneCommand")}>
          <p className="text-mute">{t("workers.detail.oneCommandLead")}</p>
          {installed && (
            <>
              <h4 className="font-medium">
                {t("workers.detail.alreadyInstalledTitle")}
              </h4>
              <p className="text-mute">
                {t("workers.detail.alreadyInstalledBody")}
              </p>
              <CommandLine
                label={t("workers.diagnostics.launcher")}
                hint={t("workers.diagnostics.launcherHint")}
                command={restartCommands(worker.id).launcher}
              />
            </>
          )}
          <h4 className="font-medium">{t("workers.detail.newMachineTitle")}</h4>
          <p className="text-mute">{t("workers.detail.newMachineBody")}</p>
          <div>
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={() => setConfirm("token")}
            >
              {t("workers.detail.regenerate")}
            </button>
          </div>
          <AdvancedSettings label={t("workers.create.advancedFiles")}>
            <p className="text-mute">{t("workers.detail.deploymentLead")}</p>
            <p className="text-mute">{t("workers.detail.tokenHidden")}</p>
            <DeploymentFiles
              env={worker.bundle.env}
              compose={worker.bundle.compose}
            />
          </AdvancedSettings>
        </AdminSection>
      )}

      <AdminSection title={t("workers.detail.revoke")}>
        <p className="text-mute">{t("workers.detail.revokeBody")}</p>
        <div>
          <button
            type="button"
            className={buttonClass("danger")}
            onClick={() => {
              setTyped("");
              setConfirm("delete");
            }}
          >
            {t("workers.detail.revokeButton")}
          </button>
        </div>
      </AdminSection>

      <ConfirmDialog
        open={confirm === "token"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={t("workers.detail.regenerateTitle")}
        cancelLabel={t("workers.dialog.cancel")}
        confirmLabel={t("workers.detail.regenerateConfirm")}
        onConfirm={() => void renew()}
        busy={busy}
      >
        <p>{t("workers.detail.regenerateBody")}</p>
        {insecure && (
          <>
            <label className="mt-3 flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={allowInsecure}
                onChange={(event) => setAllowInsecure(event.target.checked)}
              />
              <span>{t("workers.create.allowInsecure")}</span>
            </label>
            {allowInsecure && (
              <DiagnosticNotice tone="bad" role="alert">
                <p>{t("workers.create.allowInsecureWarning")}</p>
              </DiagnosticNotice>
            )}
          </>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "delete"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={t("workers.detail.revokeTitle", { name: worker.name })}
        cancelLabel={t("workers.dialog.cancel")}
        confirmLabel={t("workers.detail.revokeConfirm")}
        onConfirm={() => void remove()}
        confirmDisabled={typed !== DELETE_WORD}
        danger
        busy={busy}
      >
        <p>{t("workers.detail.revokeConfirmBody")}</p>
        <label className="mt-3 flex flex-col gap-1 text-sm">
          {t("workers.detail.deleteTypeLabel", { word: DELETE_WORD })}
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="rounded-lg border border-line-strong bg-side px-3 py-2 text-ink"
          />
        </label>
      </ConfirmDialog>
    </AdminPage>
  );
}
