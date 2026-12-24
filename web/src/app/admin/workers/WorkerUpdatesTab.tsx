import { Download, RotateCw, type LucideIcon } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import { useLoaded } from "../../api/loaded";
import { useI18n } from "../../i18n";
import type { MessageKey } from "../../i18n/messages";
import {
  AdminPage,
  AdminSection,
  AdvancedSettings,
  DiagnosticNotice,
  EmptyState,
  Fact,
  Facts,
  ItemList,
  ItemRow,
  Loaded,
  SettingRow,
  controlClass,
} from "../AdminPage";
import { useFormatDate } from "../format";
import { fetchWorkerUpdates, useWorkerUpdateActions } from "./workerUpdatesApi";

const VERSION = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** Text key of a Worker's last reported state. */
function stateKey(state: string): MessageKey {
  switch (state) {
    case "idle":
      return "workerUpdates.states.idle";
    case "pulling":
      return "workerUpdates.states.pulling";
    case "restarting":
      return "workerUpdates.states.restarting";
    case "updated":
      return "workerUpdates.states.updated";
    case "rolled_back":
      return "workerUpdates.states.rolled_back";
    case "failed":
      return "workerUpdates.states.failed";
    default:
      return "workerUpdates.states.none";
  }
}

const STATE_TONES: Record<string, PillTone> = {
  idle: "ok",
  updated: "ok",
  pulling: "busy",
  restarting: "busy",
  rolled_back: "bad",
  failed: "bad",
};

const STATE_ICONS: Record<string, LucideIcon> = {
  pulling: Download,
  restarting: RotateCw,
};

/** Text key of a stable cause code, when the screen knows it. */
function causeKey(cause: string): MessageKey | undefined {
  switch (cause) {
    case "image_pull_failed":
      return "workerUpdates.causes.image_pull_failed";
    case "digest_unknown":
      return "workerUpdates.causes.digest_unknown";
    case "target_mismatch":
      return "workerUpdates.causes.target_mismatch";
    case "updater_update_failed":
      return "workerUpdates.causes.updater_update_failed";
    case "unhealthy":
      return "workerUpdates.causes.unhealthy";
    case "rollback_failed":
      return "workerUpdates.causes.rollback_failed";
    default:
      return undefined;
  }
}

/** The Updates screen: choose the version every Worker runs, and see what each one reported. */
export function WorkerUpdatesTab() {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { state, reload } = useLoaded(fetchWorkerUpdates);
  const actions = useWorkerUpdateActions();

  const catalog = state.status === "ready" ? (state.value.catalog ?? []) : [];

  const [mode, setMode] = useState<"disabled" | "pinned" | "latest">(
    "disabled",
  );
  const [choice, setChoice] = useState("");
  const [manual, setManual] = useState("");
  const [failure, setFailure] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state.status === "ready") {
      setMode(state.value.mode);
      setChoice(state.value.target_version ?? "");
      setManual(state.value.target_version ?? "");
    }
  }, [state]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (state.status !== "ready") return;
    const useManual = !state.value.catalog_available || catalog.length === 0;
    const version =
      mode === "pinned" ? (useManual ? manual : choice).trim() : "";
    setFailure(undefined);
    setSaved(false);
    if (mode === "pinned" && !VERSION.test(version)) {
      setFailure("invalid_worker_version");
      return;
    }
    setBusy(true);
    const result = await actions.setTarget(
      mode,
      version === "" ? null : version,
    );
    setBusy(false);
    if (!result.ok) {
      setFailure(result.code);
      return;
    }
    setSaved(true);
    reload();
  }

  return (
    <AdminPage
      title={t("admin.screens.workerUpdates")}
      lead={t("workerUpdates.lead")}
    >
      <Loaded state={state} loading={t("workers.loading")} onRetry={reload}>
        {(updates) => {
          const listed = updates.catalog_available && catalog.length > 0;
          const workers = updates.workers ?? [];
          const failed = workers.filter(
            ({ state }) => state === "failed" || state === "rolled_back",
          );
          return (
            <>
              {mode === "latest" && updates.check_failed && (
                <DiagnosticNotice tone="warn" role="alert">
                  <p>{t("workerUpdates.checkFailed")}</p>
                </DiagnosticNotice>
              )}
              {failed.length > 0 && (
                <DiagnosticNotice tone="bad">
                  {failed.map(({ id, name, state, cause_code }) => (
                    <p key={id}>
                      {t("admin.fact", {
                        label: name,
                        value: t(causeKey(cause_code) ?? stateKey(state)),
                      })}
                    </p>
                  ))}
                </DiagnosticNotice>
              )}
              <form onSubmit={save} className="flex flex-col gap-4">
                <div>
                  <SettingRow
                    label={t("workerUpdates.strategyLegend")}
                    help={
                      <>
                        {mode !== "pinned" && (
                          <p>
                            {t(
                              mode === "latest"
                                ? "workerUpdates.latestHelp"
                                : "workerUpdates.disabledHelp",
                            )}
                          </p>
                        )}
                        <p>{t("workerUpdates.compatibility")}</p>
                      </>
                    }
                  >
                    {(field) => (
                      <select
                        {...field}
                        value={mode}
                        onChange={(event) =>
                          setMode(
                            event.target.value as
                              | "disabled"
                              | "pinned"
                              | "latest",
                          )
                        }
                        className="snitch-select"
                      >
                        <option value="pinned">
                          {t("workerUpdates.strategy.pinned")}
                        </option>
                        <option value="latest">
                          {t("workerUpdates.strategy.latest")}
                        </option>
                        <option value="disabled">
                          {t("workerUpdates.none")}
                        </option>
                      </select>
                    )}
                  </SettingRow>
                  {mode === "latest" && (
                    <SettingRow label={t("workerUpdates.effectiveVersion")}>
                      {(field) => (
                        <input
                          {...field}
                          value={updates.target_version ?? ""}
                          placeholder="—"
                          disabled
                          className={controlClass}
                        />
                      )}
                    </SettingRow>
                  )}
                  {mode === "pinned" && (
                    <SettingRow
                      label={t("workerUpdates.targetLabel")}
                      help={
                        listed
                          ? undefined
                          : updates.catalog_available
                            ? t("workerUpdates.noVersions")
                            : t("workerUpdates.catalogUnavailable")
                      }
                    >
                      {(field) =>
                        listed ? (
                          <select
                            {...field}
                            value={choice}
                            onChange={(event) => setChoice(event.target.value)}
                            className="snitch-select"
                          >
                            <option value="" disabled>
                              —
                            </option>
                            {catalog.map((version) => (
                              <option key={version} value={version}>
                                {version}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            {...field}
                            value={manual}
                            onChange={(event) => setManual(event.target.value)}
                            placeholder="v1.2.3"
                            className={controlClass}
                          />
                        )
                      }
                    </SettingRow>
                  )}
                </div>
                {mode === "latest" && (
                  <Facts>
                    <Fact label={t("workerUpdates.latestDetected")}>
                      {updates.latest_version ?? "—"}
                    </Fact>
                    <Fact label={t("workerUpdates.lastCheck")}>
                      {updates.checked_at
                        ? formatDate(updates.checked_at)
                        : t("workerUpdates.neverChecked")}
                    </Fact>
                  </Facts>
                )}
                {saved && (
                  <StatusNotice>{t("workerUpdates.saved")}</StatusNotice>
                )}
                {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
                <div>
                  <button
                    type="submit"
                    disabled={busy}
                    className={buttonClass("primary")}
                  >
                    {t("workerUpdates.save")}
                  </button>
                </div>
              </form>

              <AdminSection title={t("workerUpdates.reports")}>
                {workers.length === 0 ? (
                  <EmptyState>{t("workerUpdates.empty")}</EmptyState>
                ) : (
                  <ItemList label={t("workerUpdates.reports")}>
                    {workers.map((worker) => {
                      // The cause of a failure is already said under the title.
                      const cause = failed.includes(worker)
                        ? undefined
                        : causeKey(worker.cause_code);
                      return (
                        <ItemRow
                          key={worker.id}
                          name={worker.name}
                          meta={
                            <>
                              <p>
                                {t("admin.fact", {
                                  label: t("workerUpdates.version"),
                                  value: worker.version || "—",
                                })}
                                {worker.reported_at &&
                                  ` · ${formatDate(worker.reported_at)}`}
                              </p>
                              {cause && <p>{t(cause)}</p>}
                            </>
                          }
                          status={
                            <StatusPill
                              tone={STATE_TONES[worker.state] ?? "idle"}
                              icon={STATE_ICONS[worker.state]}
                            >
                              {t(stateKey(worker.state))}
                            </StatusPill>
                          }
                        />
                      );
                    })}
                  </ItemList>
                )}
              </AdminSection>

              <AdvancedSettings>
                <Facts>
                  <Fact label={t("workerUpdates.imageLabel")}>
                    <code>{updates.target_image ?? "—"}</code>
                  </Fact>
                </Facts>
              </AdvancedSettings>
            </>
          );
        }}
      </Loaded>
    </AdminPage>
  );
}
