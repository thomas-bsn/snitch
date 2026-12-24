import { Clock } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { failure as refused, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { Field } from "../../components/Field";
import { Modal } from "../../components/Modal";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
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
import { fetchWorkers, type Worker } from "../workers/workersApi";
import {
  ApiKeyField,
  ModelOptions,
  NetworkHelp,
  ServerTestPanel,
  SpeachesGuide,
  type ServerTest,
} from "./TranscriptionServer";
import { WhisperLanguageField } from "./WhisperLanguageField";

type Pipeline = components["schemas"]["TranscriptionPipeline"];
type Settings = components["schemas"]["TranscriptionSettingsState"];
type WorkerTranscriptionConfig =
  components["schemas"]["WorkerTranscriptionConfig"];

const load = () =>
  guard(async () => {
    const workers = await fetchWorkers();
    if (!workers.ok) return workers;
    const pipeline = await api.GET("/api/admin/transcription-pipeline");
    if (!pipeline.data) return refused(pipeline.error);
    const settings = await api.GET("/api/admin/transcription-settings");
    if (!settings.data) return refused(settings.error);
    return {
      ok: true,
      value: {
        workers: workers.value,
        pipeline: pipeline.data,
        settings: settings.data,
      },
    };
  });
type Value = Extract<Awaited<ReturnType<typeof load>>, { ok: true }>["value"];

const SETTINGS_PILLS = {
  unconfigured: { tone: "warn", icon: undefined },
  untested: { tone: "busy", icon: Clock },
  disabled: { tone: "idle", icon: undefined },
} as const;

/** The Transcription screen: the server and model every Worker uses, then each Worker's own state. */
export function TranscriptionTab() {
  const { t } = useI18n();
  // Read again after each action on a Worker: a failed read must not take away what is being typed.
  const { state, reload, set } = useLoaded(load, true);
  const status =
    state.status === "ready" ? state.value.settings.status : undefined;
  return (
    <AdminPage
      title={t("admin.screens.transcription")}
      lead={t("transAdmin.lead")}
      status={
        <span role="status">
          {status && (
            <StatusPill {...SETTINGS_PILLS[status]}>
              {t(`transAdmin.settingsStatus.${status}`)}
            </StatusPill>
          )}
        </span>
      }
    >
      <Loaded state={state} onRetry={reload}>
        {(value) => (
          <>
            {value.workers.first_worker && (
              <DiagnosticNotice tone="warn" role="note">
                <p>{t("transAdmin.configureBeforeWorker")}</p>
              </DiagnosticNotice>
            )}
            <WorkerErrors workers={value.workers.items} />
            <SettingsForm
              value={value}
              onSaved={(saved) => {
                set(saved);
                reload();
              }}
            />
            <TranscriptionWorkers
              workers={value.workers.items}
              enabled={value.settings.mode === "enabled"}
              reload={reload}
            />
          </>
        )}
      </Loaded>
    </AdminPage>
  );
}

/** The Workers whose last test failed, each with its cause; the row keeps the detail of the test. */
function WorkerErrors({ workers }: { workers: Worker[] }) {
  const { t } = useI18n();
  const failed = workers.flatMap(({ id, name, transcription_config }) => {
    const code = transcription_config?.error_code;
    return code ? [{ id, name, code }] : [];
  });
  if (failed.length === 0) return null;
  return (
    <DiagnosticNotice tone="bad">
      {failed.map(({ id, name, code }) => (
        <p key={id}>
          {t("admin.fact", {
            label: name,
            value:
              code === "connection_failed"
                ? t("transAdmin.errorConnectionFailed")
                : code === "model_missing"
                  ? t("transAdmin.errorModelMissing")
                  : code,
          })}
        </p>
      ))}
    </DiagnosticNotice>
  );
}

function SettingsForm({
  value,
  onSaved,
}: {
  value: Value;
  onSaved: (value: Value) => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState(false);
  const [draft, setDraft] = useState<Pipeline>();
  const [settingsDraft, setSettingsDraft] = useState<Partial<Settings>>();
  const [busy, setBusy] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [removeKey, setRemoveKey] = useState(false);
  const [serverTest, setServerTest] = useState<ServerTest>();
  const modelsId = useId();

  const config = draft ?? {
    ...value.pipeline.config,
    model:
      value.settings.mode === "unconfigured" ? "" : value.pipeline.config.model,
    language:
      value.settings.mode === "unconfigured"
        ? ""
        : value.pipeline.config.language,
  };
  const settings = { ...value.settings, ...settingsDraft };

  function change(part: Partial<Pipeline>) {
    setDraft({ ...config, ...part });
    setNotice(false);
  }
  function changeSettings(part: Partial<Settings>) {
    setSettingsDraft({ ...settings, ...part });
    setNotice(false);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setFailure(undefined);
    setBusy(true);
    try {
      const saved = await api.PUT("/api/admin/transcription-settings", {
        params: { header: mutation(session?.csrf_token) },
        body: {
          mode: settings.mode === "disabled" ? "disabled" : "enabled",
          endpoint: settings.endpoint ?? "",
          model: config.model,
          language: config.language,
          profile: settings.mode === "disabled" ? undefined : config,
          // Absent keeps the saved key; empty removes it (#285).
          ...(removeKey
            ? { api_key: "" }
            : apiKey.trim()
              ? { api_key: apiKey.trim() }
              : {}),
        },
      });
      if (!saved.data) {
        setFailure(errorCode(saved.error) ?? "unknown");
        return;
      }
      setDraft(undefined);
      setSettingsDraft(undefined);
      setApiKey("");
      setRemoveKey(false);
      setNotice(true);
      // What was saved is shown at once: the reload that follows may fail.
      onSaved({
        ...value,
        settings: saved.data,
        pipeline: enabled ? { ...value.pipeline, config } : value.pipeline,
      });
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  const enabled = settings.mode !== "disabled";
  return (
    <form
      onSubmit={(event) => void save(event)}
      className="flex flex-col gap-5"
    >
      <AdminSection title={t("transAdmin.server")}>
        <div>
          <SettingRow label={t("transAdmin.transcriptionMode")}>
            {(field) => (
              <select
                {...field}
                className="snitch-select"
                value={enabled ? "enabled" : "disabled"}
                onChange={(event) =>
                  changeSettings({
                    mode: event.target.value as "enabled" | "disabled",
                  })
                }
              >
                <option value="enabled">{t("transAdmin.enabled")}</option>
                <option value="disabled">{t("transAdmin.disabled")}</option>
              </select>
            )}
          </SettingRow>
          {enabled && (
            <>
              <SettingRow label={t("transAdmin.endpoint")}>
                {(field) => (
                  <input
                    {...field}
                    required
                    type="url"
                    maxLength={300}
                    value={settings.endpoint ?? ""}
                    onChange={(event) => {
                      changeSettings({ endpoint: event.target.value });
                      setServerTest(undefined);
                    }}
                    className={controlClass}
                  />
                )}
              </SettingRow>
              <ApiKeyField
                value={apiKey}
                onChange={(key) => {
                  setApiKey(key);
                  setNotice(false);
                }}
                saved={value.settings.has_api_key}
                remove={removeKey}
                onRemoveChange={setRemoveKey}
              />
            </>
          )}
        </div>
        {enabled && (
          <div>
            <NetworkHelp />
            <AdvancedSettings label={t("setup.transcription.install")}>
              <SpeachesGuide />
            </AdvancedSettings>
          </div>
        )}
      </AdminSection>
      <AdminSection title={t("transAdmin.modelAndLanguage")}>
        <div>
          <SettingRow
            label={t("transAdmin.model")}
            help={t("transServer.modelHint")}
          >
            {(field) => (
              <input
                {...field}
                required={enabled}
                maxLength={100}
                list={modelsId}
                value={config.model}
                onChange={(event) => change({ model: event.target.value })}
                className={controlClass}
              />
            )}
          </SettingRow>
          <WhisperLanguageField
            label={t("transAdmin.language")}
            required={enabled}
            value={config.language}
            onChange={(language) => change({ language })}
          />
        </div>
        <ModelOptions id={modelsId} models={serverTest?.models ?? []} />
        {enabled && (
          <ServerTestPanel
            endpoint={settings.endpoint ?? ""}
            model={config.model}
            apiKey={removeKey ? null : apiKey}
            onResult={setServerTest}
          />
        )}
        <AdvancedSettings label={t("transAdmin.vad")}>
          <VadSettings vad={config.vad} onChange={(vad) => change({ vad })} />
        </AdvancedSettings>
      </AdminSection>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {notice && <StatusNotice>{t("transAdmin.saved")}</StatusNotice>}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={buttonClass("primary")}>
          {t("transAdmin.save")}
        </button>
        <p className="min-w-0 flex-1 basis-60 text-xs text-mute">
          {t("transAdmin.version", {
            version: settings.version || value.pipeline.version,
          })}
        </p>
      </div>
    </form>
  );
}

function VadSettings({
  vad,
  onChange,
}: {
  vad: Pipeline["vad"];
  onChange: (vad: Pipeline["vad"]) => void;
}) {
  const { t } = useI18n();
  return (
    <div>
      <SettingRow label={t("transAdmin.mode")}>
        {(field) => (
          <select
            {...field}
            className="snitch-select"
            value={vad.mode}
            onChange={(event) =>
              onChange({
                ...vad,
                mode: event.target.value as "off" | "energy",
                version:
                  event.target.value === "off" ? "vad-off-v1" : "vad-energy-v1",
                threshold: vad.threshold ?? 0.02,
                min_speech_ms: vad.min_speech_ms ?? 100,
                min_silence_ms: vad.min_silence_ms ?? 300,
                padding_ms: vad.padding_ms ?? 100,
              })
            }
          >
            <option value="off">{t("transAdmin.off")}</option>
            <option value="energy">{t("transAdmin.energy")}</option>
          </select>
        )}
      </SettingRow>
      {vad.mode === "energy" &&
        (
          [
            ["threshold", "transAdmin.threshold", 0.001, 0.999, 0.001],
            ["min_speech_ms", "transAdmin.speech", 1, 5000, 1],
            ["min_silence_ms", "transAdmin.silence", 1, 10000, 1],
            ["padding_ms", "transAdmin.padding", 0, 2000, 1],
          ] as const
        ).map(([key, label, min, max, step]) => (
          <SettingRow key={key} label={t(label)}>
            {(field) => (
              <input
                {...field}
                type="number"
                min={min}
                max={max}
                step={step}
                value={vad[key] ?? 0}
                onChange={(event) =>
                  onChange({ ...vad, [key]: Number(event.target.value) })
                }
                className={controlClass}
              />
            )}
          </SettingRow>
        ))}
    </div>
  );
}

/** How far the configuration went on one Worker: received, tested, then active. */
function workerState(config: WorkerTranscriptionConfig | undefined): {
  tone: PillTone;
  icon?: typeof Clock;
  label:
    | "statusError"
    | "statusActive"
    | "statusAwaitingTest"
    | "statusReceived";
} {
  if (config?.error_code) return { tone: "bad", label: "statusError" };
  if (config?.active_version) return { tone: "ok", label: "statusActive" };
  if (config?.tested_version)
    return { tone: "busy", icon: Clock, label: "statusAwaitingTest" };
  return { tone: "idle", icon: Clock, label: "statusReceived" };
}

function TranscriptionWorkers({
  workers,
  enabled,
  reload,
}: {
  workers: Worker[];
  enabled: boolean;
  reload: () => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [selectedId, setSelected] = useState<string>();
  // What was typed; until then the field follows the Worker, even when a reload lands after it opened.
  const [typed, setTyped] = useState<string>();
  const selected = workers.find((worker) => worker.id === selectedId);
  const model = typed ?? selected?.transcription_model ?? "";
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState<string>();

  async function run(call: () => Promise<{ error?: unknown }>) {
    setFailure(undefined);
    setBusy(true);
    try {
      const result = await call();
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      setSelected(undefined);
      reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
      setTesting(undefined);
    }
  }
  const params = (id: string) => ({
    path: { id },
    header: mutation(session?.csrf_token),
  });

  return (
    <AdminSection title={t("transAdmin.workers")}>
      {failure && !selected && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {workers.length === 0 ? (
        <EmptyState>
          <p>{t("transAdmin.empty")}</p>
          <Link
            to="/admin/workers/new"
            className="inline-flex min-h-11 items-center text-accent-ink hover:underline"
          >
            {t("transAdmin.create")}
          </Link>
        </EmptyState>
      ) : (
        <ItemList label={t("transAdmin.workers")}>
          {workers.map((worker) => {
            const config = worker.transcription_config;
            const { tone, icon, label } = workerState(config);
            return (
              <ItemRow
                key={worker.id}
                name={worker.name}
                meta={
                  <WorkerFacts
                    worker={worker}
                    busy={busy}
                    onRemoveAddress={() =>
                      void run(() =>
                        api.DELETE(
                          "/api/admin/workers/{id}/transcription/override",
                          { params: params(worker.id) },
                        ),
                      )
                    }
                  />
                }
                status={
                  <StatusPill tone={tone} icon={icon}>
                    {t(`transAdmin.${label}`)}
                  </StatusPill>
                }
                action={
                  <div className="flex flex-wrap gap-2">
                    {enabled && worker.connected && (
                      <button
                        type="button"
                        disabled={busy}
                        className={buttonClass()}
                        onClick={() => {
                          setTesting(worker.id);
                          void run(() =>
                            api.POST(
                              "/api/admin/workers/{id}/transcription/test",
                              { params: params(worker.id) },
                            ),
                          );
                        }}
                      >
                        {testing === worker.id
                          ? t("transAdmin.testing")
                          : t("transAdmin.testFromWorker")}
                        <span className="sr-only"> {worker.name}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className={buttonClass()}
                      onClick={() => {
                        setFailure(undefined);
                        setTyped(undefined);
                        setSelected(worker.id);
                      }}
                    >
                      {t("transAdmin.workerModel")}
                      <span className="sr-only"> {worker.name}</span>
                    </button>
                  </div>
                }
              />
            );
          })}
        </ItemList>
      )}
      <Modal
        open={selected !== undefined}
        onOpenChange={(open) => !open && setSelected(undefined)}
        title={selected?.name ?? ""}
        closeLabel={t("transAdmin.close")}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!selected) return;
            void run(() =>
              api.PUT("/api/admin/workers/{id}/transcription-model", {
                params: params(selected.id),
                body: { model },
              }),
            );
          }}
          className="flex flex-col gap-4"
        >
          <p>{t("transAdmin.overrideHint")}</p>
          <Field
            label={t("transAdmin.override")}
            value={model}
            maxLength={100}
            onChange={(event) => setTyped(event.target.value)}
          />
          {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
          <div>
            <button disabled={busy} className={buttonClass("primary")}>
              {t("transAdmin.saveSimple")}
            </button>
          </div>
        </form>
      </Modal>
    </AdminSection>
  );
}

/** The address one Worker calls, the versions it holds, and its last test with the detail of the last failure. */
function WorkerFacts({
  worker,
  busy,
  onRemoveAddress,
}: {
  worker: Worker;
  busy: boolean;
  onRemoveAddress: () => void;
}) {
  const { t } = useI18n();
  const formatDate = useFormatDate();
  const config = worker.transcription_config;
  const own = config?.endpoint_override;
  const endpoint = own ?? worker.models?.transcription?.endpoint;
  const reach = worker.transcription_reachability;
  const failure = reach?.last_failure;
  return (
    <>
      <p>
        {t("admin.fact", {
          label: t("transAdmin.columns.server"),
          value: endpoint || t("transAdmin.undeclared"),
        })}
        {own && (
          <>
            {" "}
            <button
              type="button"
              disabled={busy}
              className="min-h-11 text-accent-ink underline md:min-h-0"
              onClick={onRemoveAddress}
            >
              {t("transAdmin.removeOverride")}
              <span className="sr-only"> {worker.name}</span>
            </button>
          </>
        )}
      </p>
      {config && (
        <p>
          {t("transAdmin.versions", {
            received: config.received_version || "—",
            tested: config.tested_version || "—",
            active: config.active_version || "—",
          })}
        </p>
      )}
      <p>
        {t("admin.fact", {
          label: t("transAdmin.columns.reachability"),
          value: reach
            ? `${t(reach.reachable ? "transAdmin.reach.reachable" : "transAdmin.reach.unreachable")} · ${formatDate(reach.checked_at)} · ${reach.latency_ms} ms`
            : t("transAdmin.reach.unknown"),
        })}
      </p>
      {failure && (
        <AdvancedSettings label={t("transAdmin.reach.lastFailure")}>
          <Facts>
            <Fact label={t("transAdmin.reach.method")}>
              <code>{failure.method}</code>
            </Fact>
            <Fact label={t("transAdmin.reach.url")}>
              <code className="break-all">{failure.url}</code>
            </Fact>
            <Fact label={t("transAdmin.reach.status")}>
              {failure.status_code ?? "—"}
            </Fact>
            <Fact label={t("transAdmin.reach.latency")}>
              {failure.latency_ms} ms
            </Fact>
            <Fact label={t("transAdmin.reach.errorType")}>
              {t(`transAdmin.reach.errorTypes.${failure.error_type}`)}
            </Fact>
            <Fact label={t("transAdmin.reach.excerpt")}>
              <code className="break-all">
                {failure.body_excerpt || t("transAdmin.reach.none")}
              </code>
            </Fact>
            <Fact label={t("transAdmin.reach.failedAt")}>
              {formatDate(failure.failed_at)}
            </Fact>
          </Facts>
        </AdvancedSettings>
      )}
    </>
  );
}
