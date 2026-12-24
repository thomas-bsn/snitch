import { useEffect, useId, useState, type FormEvent } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import {
  ApiKeyField,
  ModelOptions,
  NetworkHelp,
  ServerTestPanel,
  SpeachesGuide,
  type ServerTest,
} from "../../admin/transcription/TranscriptionServer";
import { SettingRow, controlClass } from "../../admin/AdminPage";
import { WhisperLanguageField } from "../../admin/transcription/WhisperLanguageField";
import { StepHeader } from "../StepHeader";

type Choice = "existing" | "install" | "later";
type Saved = { mode: string; endpoint: string; model: string };

/**
 * Step 6 (optional, #285): the transcription server the Workers call, before the first Worker. An existing server
 * or a Speaches guide lead to the same test and the same model choice; "later" saves nothing. A server already
 * configured is kept as it is: changing it belongs to Administration, Transcription.
 */
export function TranscriptionStep({
  onDone,
  skip,
}: {
  onDone: () => Promise<void>;
  skip: React.ReactNode;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const name = useId();
  const modelsId = useId();
  const [saved, setSaved] = useState<Saved>();
  const [choice, setChoice] = useState<Choice>("existing");
  const [endpoint, setEndpoint] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [language, setLanguage] = useState("");
  const [test, setTest] = useState<ServerTest>();
  const [testedModel, setTestedModel] = useState("");
  const [untestedAccepted, setUntestedAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();

  useEffect(() => {
    void api
      .GET("/api/admin/transcription-settings")
      .then(({ data, error: failed }) => {
        if (data) setSaved(data);
        else setFailure(errorCode(failed) ?? "unknown");
      })
      .catch(() => setFailure("unavailable"));
  }, []);

  const header = (
    <StepHeader
      position={6}
      total={10}
      title={t("setup.transcription.title")}
      lead={t("setup.transcription.lead")}
    />
  );

  if (saved?.mode === "enabled")
    return (
      <div className="flex max-w-xl flex-col gap-5">
        {header}
        <StatusNotice>
          {t("setup.transcription.configured", {
            endpoint: saved.endpoint,
            model: saved.model,
          })}
        </StatusNotice>
        <div>
          <button
            type="button"
            className={buttonClass("primary")}
            onClick={() => void onDone()}
          >
            {t("setup.continue")}
          </button>
        </div>
      </div>
    );

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFailure(undefined);
    try {
      const result = await api.PUT("/api/admin/transcription-settings", {
        params: { header: mutation(session?.csrf_token) },
        body: {
          mode: "enabled",
          endpoint: endpoint.trim(),
          model: model.trim(),
          language,
          ...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
        },
      });
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      setApiKey("");
      await onDone();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  const confirmed = test?.sample === "ok" && testedModel === model.trim();
  return (
    <form onSubmit={save} className="flex max-w-2xl flex-col gap-4">
      {header}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">
          {t("setup.transcription.choice")}
        </legend>
        {(["existing", "install", "later"] as const).map((option) => (
          <label key={option} className="flex min-h-11 items-start gap-2">
            <input
              type="radio"
              name={name}
              className="mt-1.5"
              checked={choice === option}
              onChange={() => setChoice(option)}
            />
            <span className="flex flex-col">
              <span>{t(`setup.transcription.${option}`)}</span>
              <span className="text-sm text-mute">
                {t(`setup.transcription.${option}Hint`)}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {choice === "later" ? (
        <div>{skip}</div>
      ) : (
        <>
          {choice === "install" && <SpeachesGuide />}
          <SettingRow
            label={t("setup.transcription.address")}
            help={t("setup.transcription.addressHint")}
          >
            {(field) => (
              <input
                {...field}
                type="url"
                required
                maxLength={300}
                value={endpoint}
                onChange={(event) => {
                  setEndpoint(event.target.value);
                  setTest(undefined);
                }}
                className={controlClass}
              />
            )}
          </SettingRow>
          <ApiKeyField value={apiKey} onChange={setApiKey} />
          <NetworkHelp />
          <ServerTestPanel
            endpoint={endpoint}
            model={model}
            apiKey={apiKey}
            onResult={(result) => {
              setTest(result);
              setTestedModel(model.trim());
            }}
          />
          <SettingRow
            label={t("transServer.model_field")}
            help={t("transServer.modelHint")}
          >
            {(field) => (
              <input
                {...field}
                required
                maxLength={100}
                list={modelsId}
                value={model}
                onChange={(event) => setModel(event.target.value)}
                className={controlClass}
              />
            )}
          </SettingRow>
          <ModelOptions id={modelsId} models={test?.models ?? []} />
          <WhisperLanguageField
            label={t("transAdmin.language")}
            required
            value={language}
            onChange={setLanguage}
          />
          {!confirmed && model.trim() !== "" && (
            <label className="flex min-h-11 items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={untestedAccepted}
                onChange={(event) => setUntestedAccepted(event.target.checked)}
              />
              {t("transServer.untestedWarning")}
            </label>
          )}
          {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
          <div className="flex flex-wrap gap-2">
            {skip}
            <button
              type="submit"
              disabled={
                busy ||
                !endpoint.trim() ||
                !model.trim() ||
                !language ||
                (!confirmed && !untestedAccepted)
              }
              className={buttonClass("primary")}
            >
              {busy ? t("setup.saving") : t("setup.saveContinue")}
            </button>
          </div>
        </>
      )}
      {choice === "later" && failure && (
        <ErrorAlert>{error(failure)}</ErrorAlert>
      )}
    </form>
  );
}
