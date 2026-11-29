import { useId, useState } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { Disclosure } from "../../components/Disclosure";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { CommandLine } from "../workers/OfflineDiagnostics";

export type ServerTest = components["schemas"]["TranscriptionServerTest"];

/**
 * Tests the address from Snitch (#285): the server answers, lists its models, and the chosen model really
 * transcribes a synthetic sample. Each level is shown on its own line, so "reachable" never reads as "operational".
 */
export function ServerTestPanel({
  endpoint,
  model,
  apiKey,
  onResult,
}: {
  endpoint: string;
  model: string;
  /** The key typed in the form; empty uses the saved one for the saved address, null tests without a key. */
  apiKey: string | null;
  onResult: (result: ServerTest | undefined) => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [result, setResult] = useState<ServerTest>();

  async function run() {
    setBusy(true);
    setFailure(undefined);
    try {
      const answer = await api.POST("/api/admin/transcription-settings/test", {
        params: { header: mutation(session?.csrf_token) },
        body: {
          endpoint: endpoint.trim(),
          ...(model.trim() ? { model: model.trim() } : {}),
          ...(apiKey === null
            ? { api_key: "" }
            : apiKey.trim()
              ? { api_key: apiKey.trim() }
              : {}),
        },
      });
      setResult(answer.data);
      onResult(answer.data);
      if (answer.error) setFailure(errorCode(answer.error) ?? "unknown");
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <button
          type="button"
          className={buttonClass("secondary")}
          disabled={busy || endpoint.trim() === ""}
          onClick={() => void run()}
        >
          {busy ? t("transServer.testing") : t("transServer.test")}
        </button>
      </div>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {result && (
        <div role="status">
          <ul className="flex flex-col gap-1 text-sm">
            <li className={result.failure ? "text-bad-fg" : ""}>
              {result.failure
                ? t(`transServer.failure.${result.failure}`)
                : t("transServer.reachable", { ms: result.latency_ms })}
            </li>
            {result.reachable && !result.failure && (
              <li>
                {result.models_listed
                  ? t("transServer.listed", { count: result.models.length })
                  : t("transServer.notListed")}
              </li>
            )}
            {!result.failure && result.model_status !== "none" && (
              <li
                className={
                  result.model_status === "not_listed" ? "text-bad-fg" : ""
                }
              >
                {t(`transServer.model.${result.model_status}`)}
              </li>
            )}
            {result.sample === "ok" && (
              <li className="text-success">
                {t("transServer.sampleOk", { ms: result.sample_latency_ms })}
              </li>
            )}
            {result.sample === "failed" && (
              <li className="text-bad-fg">
                {t(
                  `transServer.sampleFailure.${result.sample_failure || "connection"}`,
                  {
                    status: result.sample_status_code,
                  },
                )}
              </li>
            )}
            {!result.failure && result.model_status === "none" && (
              <li className="text-mute">{t("transServer.chooseModel")}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The models the server listed, offered under the model field; any other name can still be typed. */
export function ModelOptions({ id, models }: { id: string; models: string[] }) {
  return (
    <datalist id={id}>
      {models.map((model) => (
        <option key={model} value={model} />
      ))}
    </datalist>
  );
}

/** The bearer key field: never prefilled, a blank field keeps the saved key. */
export function ApiKeyField({
  value,
  onChange,
  saved,
  remove,
  onRemoveChange,
}: {
  value: string;
  onChange: (value: string) => void;
  saved?: boolean;
  remove?: boolean;
  onRemoveChange?: (remove: boolean) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {t("transServer.key")}
      </label>
      <input
        id={id}
        type="password"
        autoComplete="off"
        maxLength={500}
        value={value}
        disabled={remove}
        aria-describedby={`${id}-hint`}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-lg border border-line-strong bg-surface px-3 text-ink md:h-10"
      />
      <p id={`${id}-hint`} className="text-xs text-mute">
        {saved ? t("transServer.keyKept") : t("transServer.keyHint")}
      </p>
      {saved && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={remove}
            onChange={(event) => onRemoveChange?.(event.target.checked)}
          />
          {t("transServer.keyRemove")}
        </label>
      )}
    </div>
  );
}

/** Where the transcription server runs, and what the address must be so that Snitch and the Workers reach it. */
export function NetworkHelp() {
  const { t } = useI18n();
  return (
    <Disclosure
      id="transcription-network-help"
      label={t("transServer.network.title")}
    >
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm">
        <li>{t("transServer.network.localhost")}</li>
        <li>{t("transServer.network.workers")}</li>
        <li>{t("transServer.network.nas")}</li>
        <li>{t("transServer.network.remote")}</li>
        <li>{t("transServer.network.roles")}</li>
      </ul>
    </Disclosure>
  );
}

// Commands from the official Speaches installation page (https://speaches.ai/installation/), read on 2026-11-28:
// images latest-cpu and latest-cuda, port 8000, model cache in the hf-hub-cache volume. API_KEY is the Speaches
// setting that requires a key on every request (https://speaches.ai/configuration/); passed by name, never typed
// on the command line.
const SPEACHES_RUN = (gpu: boolean) =>
  `docker run --rm --detach --publish 8000:8000 --name speaches --env API_KEY --volume hf-hub-cache:/home/ubuntu/.cache/huggingface/hub${gpu ? " --gpus=all" : ""} ghcr.io/speaches-ai/speaches:latest-${gpu ? "cuda" : "cpu"}`;
const SPEACHES_COMMANDS = {
  checks:
    "docker version && docker compose version && free -h && df -h && (ss -ltn 'sport = :8000' | tail -n +2)",
  gpuCheck:
    "docker run --rm --gpus all ubuntu nvidia-smi --query-gpu=name,memory.total,memory.used --format=csv",
  key: "read -rs API_KEY && export API_KEY",
  registry:
    'curl -H "Authorization: Bearer $API_KEY" http://localhost:8000/v1/registry',
  download:
    'curl -X POST -H "Authorization: Bearer $API_KEY" "http://localhost:8000/v1/models/$MODEL_ID"',
  installed:
    'curl -H "Authorization: Bearer $API_KEY" http://localhost:8000/v1/models',
  stop: "docker stop speaches",
  update: (gpu: boolean) =>
    `docker pull ghcr.io/speaches-ai/speaches:latest-${gpu ? "cuda" : "cpu"}`,
};

/**
 * A reference installation of Speaches, run by the Administrator on the machine they choose. Snitch never runs
 * these commands; once the server answers, its address goes through the same test as any existing server.
 */
export function SpeachesGuide() {
  const { t } = useI18n();
  const [gpu, setGpu] = useState(false);
  const name = useId();
  const command = (
    key:
      | "checks"
      | "gpuCheck"
      | "key"
      | "run"
      | "registry"
      | "download"
      | "installed"
      | "stop"
      | "update",
    text: string,
  ) => (
    <CommandLine
      label={t(`transServer.speaches.${key}`)}
      hint={t(`transServer.speaches.${key}Hint`)}
      command={text}
    />
  );
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h3 className="font-semibold">{t("transServer.speaches.title")}</h3>
      <p className="text-sm">{t("transServer.speaches.lead")}</p>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 font-medium">
          {t("transServer.speaches.host")}
        </legend>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name={name}
            checked={!gpu}
            onChange={() => setGpu(false)}
          />
          {t("transServer.speaches.cpu")}
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name={name}
            checked={gpu}
            onChange={() => setGpu(true)}
          />
          {t("transServer.speaches.gpu")}
        </label>
      </fieldset>
      <p className="text-sm">
        {t("transServer.speaches.windows")}{" "}
        <a
          className="inline-flex min-h-11 min-w-11 items-center text-accent-ink underline"
          href="https://learn.microsoft.com/windows/wsl/install"
          target="_blank"
          rel="noreferrer"
        >
          WSL2
        </a>
        {" · "}
        <a
          className="inline-flex min-h-11 min-w-11 items-center text-accent-ink underline"
          href="https://docs.docker.com/desktop/features/wsl/"
          target="_blank"
          rel="noreferrer"
        >
          Docker Desktop (WSL2)
        </a>
        {gpu && (
          <>
            {" · "}
            <a
              className="inline-flex min-h-11 min-w-11 items-center text-accent-ink underline"
              href="https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html"
              target="_blank"
              rel="noreferrer"
            >
              NVIDIA Container Toolkit
            </a>
          </>
        )}
      </p>
      {command("checks", SPEACHES_COMMANDS.checks)}
      {gpu && command("gpuCheck", SPEACHES_COMMANDS.gpuCheck)}
      <p className="text-sm">{t("transServer.speaches.resources")}</p>
      {command("key", SPEACHES_COMMANDS.key)}
      {command("run", SPEACHES_RUN(gpu))}
      {command("registry", SPEACHES_COMMANDS.registry)}
      {command("download", SPEACHES_COMMANDS.download)}
      {command("installed", SPEACHES_COMMANDS.installed)}
      {command("stop", SPEACHES_COMMANDS.stop)}
      {command("update", SPEACHES_COMMANDS.update(gpu))}
      <p role="note" className="text-sm font-medium">
        {t("transServer.speaches.internet")}
      </p>
      <p className="text-sm">
        {t("transServer.speaches.sources")}{" "}
        <a
          className="inline-flex min-h-11 min-w-11 items-center text-accent-ink underline"
          href="https://speaches.ai/installation/"
          target="_blank"
          rel="noreferrer"
        >
          speaches.ai/installation
        </a>
        {" · "}
        <a
          className="inline-flex min-h-11 min-w-11 items-center text-accent-ink underline"
          href="https://speaches.ai/usage/model-discovery/"
          target="_blank"
          rel="noreferrer"
        >
          speaches.ai/usage/model-discovery
        </a>
      </p>
    </section>
  );
}
