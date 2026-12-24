import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import {
  AdvancedSettings,
  DiagnosticNotice,
  Loaded,
  SettingRow,
  ToggleRow,
  controlClass,
} from "../AdminPage";
import { whisperLanguageLabel } from "../transcription/whisperLanguages";
import { DeploymentFiles } from "./DeploymentFiles";
import { InstallGuide } from "./InstallGuide";
import {
  fetchWorkers,
  useWorkerActions,
  type WorkerRegistration,
} from "./workersApi";

type WorkerCreateFormProps = {
  onDone: (worker: WorkerRegistration) => void;
  secondaryAction?: ReactNode;
};

/** The library's configuration belongs to Transcription, even for the first Worker. */
export function WorkerCreateForm({
  onDone,
  secondaryAction,
}: WorkerCreateFormProps) {
  const { t, error, language } = useI18n();
  const actions = useWorkerActions();
  const { state, reload } = useLoaded(fetchWorkers);
  const [name, setName] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [created, setCreated] = useState<WorkerRegistration>();
  const [copied, setCopied] = useState(false);
  const [allowInsecure, setAllowInsecure] = useState(false);
  const [managedRestart, setManagedRestart] = useState(false);

  if (state.status !== "ready")
    return (
      <Loaded state={state} loading={t("workers.loading")} onRetry={reload}>
        {() => null}
      </Loaded>
    );

  const page = state.value;
  const profile = page.transcription;
  const enabled = profile.mode === "enabled";
  const insecure = !page.snitch_url.toLowerCase().startsWith("https://");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFailure(undefined);
    const result = await actions.create({
      name: (name ?? `worker-${page.items.length + 1}`).trim(),
      allowInsecureInstall: insecure && allowInsecure,
      managedRestart,
    });
    setBusy(false);
    if (result.ok) setCreated(result.value);
    else setFailure(result.code);
  }

  if (created) {
    return (
      <div className="flex max-w-2xl flex-col gap-4">
        <StatusNotice>{t("workers.create.shownOnce")}</StatusNotice>
        {!created.install_command && (
          <ErrorAlert>{t("workers.create.insecureUnavailable")}</ErrorAlert>
        )}
        <h3 className="text-base font-semibold">{t("workers.guide.title")}</h3>
        <p>{t("workers.create.installLead")}</p>
        <InstallGuide />
        <textarea
          readOnly
          aria-label={t("workers.create.installCommand")}
          value={created.install_command ?? ""}
          rows={4}
          className="w-full resize-y rounded-lg border border-line-strong bg-side p-3 font-mono text-xs text-ink"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass("secondary")}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  created.install_command ?? "",
                );
                setCopied(true);
              } catch {
                setFailure("clipboard_unavailable");
              }
            }}
          >
            {copied
              ? t("workers.files.copied")
              : t("workers.create.copyCommand")}
          </button>
          <button
            type="button"
            className={buttonClass("primary")}
            onClick={() => onDone(created)}
          >
            {t("workers.create.done")}
          </button>
        </div>
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
        <AdvancedSettings label={t("workers.create.advancedFiles")}>
          <DeploymentFiles
            env={created.bundle.env}
            compose={created.bundle.compose}
          />
        </AdvancedSettings>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4"
    >
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {insecure && (
        <DiagnosticNotice tone="warn" role="note">
          <p>{t("workers.create.insecure")}</p>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="shrink-0"
              checked={allowInsecure}
              onChange={(event) => setAllowInsecure(event.target.checked)}
            />
            <span>{t("workers.create.allowInsecure")}</span>
          </label>
        </DiagnosticNotice>
      )}
      {insecure && allowInsecure && (
        <DiagnosticNotice tone="bad" role="alert">
          <p>{t("workers.create.allowInsecureWarning")}</p>
        </DiagnosticNotice>
      )}
      <div>
        <SettingRow
          label={t("workers.create.name")}
          help={t("workers.create.nameHint")}
        >
          {(field) => (
            <input
              {...field}
              className={controlClass}
              value={name ?? `worker-${page.items.length + 1}`}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={64}
              autoComplete="off"
            />
          )}
        </SettingRow>
        <ToggleRow
          label={t("workers.create.managedRestart")}
          help={t("workers.create.managedRestartHint")}
          checked={managedRestart}
          onChange={setManagedRestart}
        />
        <SettingRow
          label={t("workers.create.snitch")}
          help={
            <>
              {t("workers.create.snitchHint")}{" "}
              <a
                className="inline-flex min-h-11 items-center text-accent-ink underline md:min-h-0"
                href="https://github.com/thomas-bsn/snitch/blob/main/docs/access.md#adresse-publique"
                target="_blank"
                rel="noreferrer"
              >
                {t("workers.create.publicAddressLink")}
              </a>
            </>
          }
        >
          {(field) => (
            <input
              {...field}
              className={controlClass}
              value={page.snitch_url}
              readOnly
            />
          )}
        </SettingRow>
        <SettingRow
          label={t("workers.create.whisper")}
          help={t("workers.create.whisperHint")}
        >
          {(field) => (
            <input
              {...field}
              className={controlClass}
              value={enabled ? profile.endpoint : ""}
              readOnly
            />
          )}
        </SettingRow>
        <SettingRow
          label={t("workers.create.libraryModel")}
          help={t("workers.create.libraryModelHint")}
        >
          {(field) => (
            <input
              {...field}
              className={controlClass}
              value={enabled ? profile.model : ""}
              readOnly
            />
          )}
        </SettingRow>
        <SettingRow
          label={t("workers.create.language")}
          help={t("workers.create.languageHint")}
        >
          {(field) => (
            <input
              {...field}
              className={controlClass}
              value={
                enabled ? whisperLanguageLabel(profile.language, language) : ""
              }
              readOnly
            />
          )}
        </SettingRow>
      </div>
      <Link
        className="inline-flex min-h-11 items-center self-start text-accent-ink underline md:min-h-0"
        to="/admin/transcription"
      >
        {t("workers.create.editTranscription")}
      </Link>
      {!enabled && (
        <StatusNotice>
          {profile.mode === "disabled"
            ? t("workers.create.transcriptionDisabled")
            : t("workers.create.transcriptionUnconfigured")}
        </StatusNotice>
      )}
      <p className="text-mute">{t("workers.create.hfTerminalHint")}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className={buttonClass("primary")}
        >
          {busy ? t("workers.create.submitting") : t("workers.create.submit")}
        </button>
        {secondaryAction}
      </div>
    </form>
  );
}
