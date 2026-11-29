import { useCallback, useId, useState, type FormEvent } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { Field } from "../../components/Field";
import { Modal } from "../../components/Modal";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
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
type WorkerTranscriptionReachability =
  components["schemas"]["WorkerTranscriptionReachability"];

async function load() {
  try {
    const workers = await fetchWorkers();
    if (!workers.ok) return workers;
    const { data, error } = await api.GET("/api/admin/transcription-pipeline");
    if (!data)
      return { ok: false, code: errorCode(error) ?? "unknown" } as const;
    const settings = await api.GET("/api/admin/transcription-settings");
    if (!settings.data)
      return {
        ok: false,
        code: errorCode(settings.error) ?? "unknown",
      } as const;
    return {
      ok: true,
      value: {
        workers: workers.value,
        pipeline: data,
        settings: settings.data,
      },
    } as const;
  } catch {
    return { ok: false, code: "unavailable" } as const;
  }
}

export function TranscriptionTab() {
  const { t, error } = useI18n();
  const { session } = useSession();
  const { state, reload } = useLoaded(load);
  const [selected, setSelected] = useState<Worker | null>(null);
  const [overrideKind, setOverrideKind] = useState<"model" | "endpoint" | null>(
    null,
  );
  const [overrideValue, setOverrideValue] = useState("");
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState(false);
  const [draft, setDraft] = useState<Pipeline>();
  const [settingsDraft, setSettingsDraft] = useState<Partial<Settings>>();
  const [busy, setBusy] = useState(false);
  const [testingWorker, setTestingWorker] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [removeKey, setRemoveKey] = useState(false);
  const [serverTest, setServerTest] = useState<ServerTest>();
  const modelsId = useId();
  const read = useCallback(() => reload(), [reload]);

  if (state.status === "loading")
    return <p role="status">{t("app.loading")}</p>;
  if (state.status === "failed")
    return <ErrorAlert>{error(state.code)}</ErrorAlert>;

  const config = draft ?? {
    ...state.value.pipeline.config,
    model:
      state.value.settings.mode === "unconfigured"
        ? ""
        : state.value.pipeline.config.model,
    language:
      state.value.settings.mode === "unconfigured"
        ? ""
        : state.value.pipeline.config.language,
  };
  const settings = { ...state.value.settings, ...settingsDraft };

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
      if (saved.error) {
        setFailure(errorCode(saved.error) ?? "unknown");
        return;
      }
      setDraft(undefined);
      setSettingsDraft(undefined);
      setApiKey("");
      setRemoveKey(false);
      setNotice(true);
      read();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  async function saveOverride(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setFailure(undefined);
    setBusy(true);
    try {
      let result;
      if (overrideKind === "model") {
        result = await api.PUT("/api/admin/workers/{id}/transcription-model", {
          params: {
            path: { id: selected.id },
            header: mutation(session?.csrf_token),
          },
          body: { model: overrideValue },
        });
      } else if (overrideKind === "endpoint") {
        result = await api.PUT(
          "/api/admin/workers/{id}/transcription/override",
          {
            params: {
              path: { id: selected.id },
              header: mutation(session?.csrf_token),
            },
            body: { endpoint_override: overrideValue },
          },
        );
      }
      if (result?.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      setSelected(null);
      setOverrideKind(null);
      read();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  async function removeEndpointOverride(workerId: string) {
    setFailure(undefined);
    setBusy(true);
    try {
      const result = await api.DELETE(
        "/api/admin/workers/{id}/transcription/override",
        {
          params: {
            path: { id: workerId },
            header: mutation(session?.csrf_token),
          },
        },
      );
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      read();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  async function requestTest(workerId: string) {
    setTestingWorker(workerId);
    setFailure(undefined);
    try {
      const result = await api.POST(
        "/api/admin/workers/{id}/transcription/test",
        {
          params: {
            path: { id: workerId },
            header: mutation(session?.csrf_token),
          },
        },
      );
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      read();
    } catch {
      setFailure("unavailable");
    } finally {
      setTestingWorker(null);
    }
  }

  function getWorkerConfig(
    worker: Worker,
  ): WorkerTranscriptionConfig | undefined {
    return worker.transcription_config;
  }

  // Last test of the transcription server by this Worker, with the detail of the last failure.
  function renderReachability(
    reach: WorkerTranscriptionReachability | null | undefined,
  ) {
    if (!reach)
      return <span className="text-mute">{t("transAdmin.reach.unknown")}</span>;
    const failure = reach.last_failure;
    return (
      <div className="flex flex-col gap-1 text-sm">
        <span className={reach.reachable ? "text-success" : "text-error"}>
          {reach.reachable
            ? t("transAdmin.reach.reachable")
            : t("transAdmin.reach.unreachable")}
        </span>
        <span className="text-mute">
          {t("transAdmin.reach.checkedAt")} :{" "}
          {new Date(reach.checked_at).toLocaleString()} · {reach.latency_ms} ms
        </span>
        {failure && (
          <details>
            <summary className="cursor-pointer">
              {t("transAdmin.reach.lastFailure")}
            </summary>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt>{t("transAdmin.reach.method")}</dt>
              <dd className="text-mono">{failure.method}</dd>
              <dt>{t("transAdmin.reach.url")}</dt>
              <dd className="text-mono break-all">{failure.url}</dd>
              <dt>{t("transAdmin.reach.status")}</dt>
              <dd className="text-mono">{failure.status_code ?? "—"}</dd>
              <dt>{t("transAdmin.reach.latency")}</dt>
              <dd className="text-mono">{failure.latency_ms} ms</dd>
              <dt>{t("transAdmin.reach.errorType")}</dt>
              <dd>{t(`transAdmin.reach.errorTypes.${failure.error_type}`)}</dd>
              <dt>{t("transAdmin.reach.excerpt")}</dt>
              <dd className="text-mono break-all">
                {failure.body_excerpt || t("transAdmin.reach.none")}
              </dd>
              <dt>{t("transAdmin.reach.failedAt")}</dt>
              <dd>{new Date(failure.failed_at).toLocaleString()}</dd>
            </dl>
          </details>
        )}
      </div>
    );
  }

  function getStatusBadge(config: WorkerTranscriptionConfig | undefined) {
    if (!config) return t("transAdmin.statusReceived");
    if (config.error_code === "connection_failed")
      return t("transAdmin.errorConnectionFailed");
    if (config.error_code === "model_missing")
      return t("transAdmin.errorModelMissing");
    if (config.active_version) return t("transAdmin.statusActive");
    if (config.tested_version) return t("transAdmin.statusAwaitingTest");
    if (config.received_version) return t("transAdmin.statusReceived");
    return t("transAdmin.statusReceived");
  }

  function getStatusClass(config: WorkerTranscriptionConfig | undefined) {
    if (!config) return "text-mute";
    if (config.error_code) return "text-error";
    if (config.active_version) return "text-success";
    if (config.tested_version) return "text-warning";
    return "text-mute";
  }

  function getEndpointDisplay(
    worker: Worker,
    config: WorkerTranscriptionConfig | undefined,
  ) {
    const endpoint =
      config?.endpoint_override ?? worker.models?.transcription?.endpoint;
    if (!endpoint) return t("transAdmin.undeclared");
    if (config?.endpoint_override) {
      return (
        <span className="flex items-center gap-2">
          <code className="bg-muted px-1.5 py-0.5 rounded text-sm">
            {endpoint}
          </code>
          <button
            type="button"
            className="text-xs text-accent-ink underline"
            onClick={(e) => {
              e.stopPropagation();
              removeEndpointOverride(worker.id);
            }}
            title={t("transAdmin.removeOverride")}
          >
            {t("transAdmin.removeOverride")}
          </button>
        </span>
      );
    }
    return (
      <code className="bg-muted px-1.5 py-0.5 rounded text-sm">{endpoint}</code>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={(event) => void save(event)}
        className="flex max-w-xl flex-col gap-4"
      >
        <h2 className="text-lg font-semibold">{t("transAdmin.title")}</h2>
        <p role="status">{t(`transAdmin.settingsStatus.${settings.status}`)}</p>
        {state.value.workers.first_worker && (
          <p>{t("transAdmin.configureBeforeWorker")}</p>
        )}
        <label className="flex flex-col gap-2">
          {t("transAdmin.transcriptionMode")}
          <select
            className="h-11 rounded-lg border border-line-strong bg-surface px-3"
            value={settings.mode === "disabled" ? "disabled" : "enabled"}
            onChange={(event) =>
              changeSettings({
                mode: event.target.value as "enabled" | "disabled",
                status:
                  event.target.value === "disabled" ? "disabled" : "untested",
              })
            }
          >
            <option value="enabled">{t("transAdmin.enabled")}</option>
            <option value="disabled">{t("transAdmin.disabled")}</option>
          </select>
        </label>
        {settings.mode !== "disabled" && (
          <>
            <Field
              label={t("transAdmin.endpoint")}
              required
              type="url"
              maxLength={300}
              value={settings.endpoint ?? ""}
              onChange={(event) => {
                changeSettings({ endpoint: event.target.value });
                setServerTest(undefined);
              }}
            />
            <ApiKeyField
              value={apiKey}
              onChange={(value) => {
                setApiKey(value);
                setNotice(false);
              }}
              saved={state.value.settings.has_api_key}
              remove={removeKey}
              onRemoveChange={setRemoveKey}
            />
            <NetworkHelp />
          </>
        )}
        <p className="text-mute">
          {t("transAdmin.version", {
            version: settings.version || state.value.pipeline.version,
          })}
        </p>
        <Field
          label={t("transAdmin.model")}
          hint={t("transServer.modelHint")}
          required={settings.mode !== "disabled"}
          maxLength={100}
          list={modelsId}
          value={config.model}
          onChange={(event) => change({ model: event.target.value })}
        />
        <ModelOptions id={modelsId} models={serverTest?.models ?? []} />
        {settings.mode !== "disabled" && (
          <ServerTestPanel
            endpoint={settings.endpoint ?? ""}
            model={config.model}
            apiKey={removeKey ? null : apiKey}
            onResult={setServerTest}
          />
        )}
        <WhisperLanguageField
          label={t("transAdmin.language")}
          required={settings.mode !== "disabled"}
          value={config.language}
          onChange={(language) => change({ language })}
        />
        <details className="rounded-lg border border-line p-4">
          <summary className="cursor-pointer font-medium">
            {t("transAdmin.vad")}
          </summary>
          <label className="mt-3 flex flex-col gap-2">
            {t("transAdmin.mode")}
            <select
              className="h-11 rounded-lg border border-line-strong bg-surface px-3"
              value={config.vad.mode}
              onChange={(event) =>
                change({
                  vad: {
                    ...config.vad,
                    mode: event.target.value as "off" | "energy",
                    version:
                      event.target.value === "off"
                        ? "vad-off-v1"
                        : "vad-energy-v1",
                    threshold: config.vad.threshold ?? 0.02,
                    min_speech_ms: config.vad.min_speech_ms ?? 100,
                    min_silence_ms: config.vad.min_silence_ms ?? 300,
                    padding_ms: config.vad.padding_ms ?? 100,
                  },
                })
              }
            >
              <option value="off">{t("transAdmin.off")}</option>
              <option value="energy">{t("transAdmin.energy")}</option>
            </select>
          </label>
          {config.vad.mode === "energy" && (
            <div className="mt-3 flex flex-col gap-3">
              {(
                [
                  ["threshold", "transAdmin.threshold", 0.001, 0.999, 0.001],
                  ["min_speech_ms", "transAdmin.speech", 1, 5000, 1],
                  ["min_silence_ms", "transAdmin.silence", 1, 10000, 1],
                  ["padding_ms", "transAdmin.padding", 0, 2000, 1],
                ] as const
              ).map(([key, label, min, max, step]) => (
                <Field
                  key={key}
                  label={t(label)}
                  type="number"
                  min={min}
                  max={max}
                  step={step}
                  value={config.vad[key] ?? 0}
                  onChange={(event) =>
                    change({
                      vad: { ...config.vad, [key]: Number(event.target.value) },
                    })
                  }
                />
              ))}
            </div>
          )}
        </details>
        {settings.mode !== "disabled" && (
          <details className="rounded-lg border border-line p-4">
            <summary className="cursor-pointer font-medium">
              {t("setup.transcription.install")}
            </summary>
            <div className="mt-3">
              <SpeachesGuide />
            </div>
          </details>
        )}
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
        {notice && <StatusNotice>{t("transAdmin.saved")}</StatusNotice>}
        <div>
          <button disabled={busy} className={buttonClass("primary")}>
            {t("transAdmin.save")}
          </button>
        </div>
      </form>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t("transAdmin.workers")}</h2>
        <div
          role="region"
          tabIndex={0}
          aria-label={t("transAdmin.workers")}
          className="overflow-x-auto"
        >
          <table className="w-full min-w-[52rem] text-left">
            <thead>
              <tr>
                {(
                  [
                    "name",
                    "server",
                    "receivedVersion",
                    "testedVersion",
                    "activeVersion",
                    "error",
                    "reachability",
                    "status",
                  ] as const
                ).map((key) => (
                  <th key={key} scope="col" className="p-2">
                    {t(`transAdmin.columns.${key}`)}
                  </th>
                ))}
                <th scope="col" className="p-2">
                  {t("transAdmin.testFromWorker")}
                </th>
              </tr>
            </thead>
            <tbody>
              {state.value.workers.items.map((worker) => {
                const wconfig = getWorkerConfig(worker);
                return (
                  <tr key={worker.id} className="border-t border-line">
                    <td className="p-2">
                      <button
                        type="button"
                        className="text-accent-ink underline"
                        onClick={() => {
                          setSelected(worker);
                          setOverrideKind("model");
                          setOverrideValue(worker.transcription_model ?? "");
                        }}
                      >
                        {worker.name}
                      </button>
                    </td>
                    <td className="p-2">
                      {getEndpointDisplay(worker, wconfig)}
                    </td>
                    <td className="p-2 text-mono text-sm">
                      {wconfig?.received_version || t("transAdmin.noOverride")}
                    </td>
                    <td className="p-2 text-mono text-sm">
                      {wconfig?.tested_version || "—"}
                    </td>
                    <td className="p-2 text-mono text-sm">
                      {wconfig?.active_version || "—"}
                    </td>
                    <td className="p-2 text-mono text-sm">
                      {wconfig?.error_code || "—"}
                    </td>
                    <td className="p-2">
                      {renderReachability(worker.transcription_reachability)}
                    </td>
                    <td className="p-2">
                      <span className={getStatusClass(wconfig)}>
                        {getStatusBadge(wconfig)}
                      </span>
                    </td>
                    <td className="p-2">
                      {settings.mode === "enabled" && worker.connected && (
                        <button
                          type="button"
                          disabled={busy || testingWorker === worker.id}
                          className={`${buttonClass("secondary")} text-sm`}
                          onClick={() => requestTest(worker.id)}
                        >
                          {testingWorker === worker.id
                            ? t("transAdmin.testing")
                            : t("transAdmin.testFromWorker")}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <Modal
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            setOverrideKind(null);
          }
        }}
        title={selected?.name ?? ""}
        closeLabel={t("transAdmin.close")}
      >
        <form
          onSubmit={(event) => void saveOverride(event)}
          className="flex flex-col gap-4"
        >
          {overrideKind === "model" && (
            <>
              <p>{t("transAdmin.overrideHint")}</p>
              <Field
                label={t("transAdmin.override")}
                value={overrideValue}
                maxLength={100}
                onChange={(event) => setOverrideValue(event.target.value)}
              />
            </>
          )}
          {overrideKind === "endpoint" && (
            <>
              <p>{t("transAdmin.endpointOverrideHint")}</p>
              <Field
                label={t("transAdmin.endpointOverride")}
                placeholder={t("transAdmin.endpointOverridePlaceholder")}
                value={overrideValue}
                maxLength={300}
                type="url"
                onChange={(event) => setOverrideValue(event.target.value)}
              />
            </>
          )}
          {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
          <div>
            <button disabled={busy} className={buttonClass("primary")}>
              {t("transAdmin.saveSimple")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
