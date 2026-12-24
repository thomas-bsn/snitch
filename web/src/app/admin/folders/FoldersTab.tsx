import { VideoStorage } from "../../library/VideoStorage";
import { RootIndexingPanel } from "../../library/RootIndexingPanel";
import { AutomaticAnalysisSetting } from "./AutomaticAnalysisSetting";
import { useState, type FormEvent } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { Field } from "../../components/Field";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import {
  AdminPage,
  AdminSection,
  AdvancedSettings,
  DiagnosticNotice,
  EmptyState,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";
import { useFormatDate } from "../format";

type Source = components["schemas"]["Source"];
async function load() {
  try {
    const r = await api.GET("/api/admin/sources");
    return r.data
      ? { ok: true as const, value: r.data }
      : { ok: false as const, code: errorCode(r.error) ?? "unknown" };
  } catch {
    return { ok: false as const, code: "unavailable" };
  }
}

const HEALTH_TONES: Record<Source["health"], PillTone> = {
  ready: "ok",
  warning: "bad",
  unavailable: "bad",
};

/**
 * The Folders and Root screen: indexing the whole Racine vidéo first (#275), then the Racine itself,
 * what happens to new videos, and the additional read-only folders older installations still watch.
 */
export function FoldersTab() {
  const { t } = useI18n();
  const { state, reload } = useLoaded(load);
  // Without a Racine there is nothing to index: the screen asks for the folder first.
  const rootless =
    state.status === "ready" &&
    !state.value.items.some((source) => source.managed_root);
  return (
    <AdminPage title={t("admin.screens.folders")} lead={t("folders.lead")}>
      {rootless ? (
        <DiagnosticNotice tone="warn">
          <p>{t("folders.noRoot")}</p>
        </DiagnosticNotice>
      ) : (
        // The panel is narrower in the setup wizard; here it takes the width of the screen.
        <div className="[&>section]:max-w-none">
          <RootIndexingPanel />
        </div>
      )}
      <VideoStorage onRootSaved={reload} />
      <AutomaticAnalysisSetting />
      <AdminSection title={t("folders.title")}>
        <p className="max-w-2xl text-mute">{t("folders.legacyHint")}</p>
        <Loaded state={state} onRetry={reload}>
          {({ items, allowed_roots }) => (
            <WatchedFolders
              sources={items.filter((source) => !source.managed_root)}
              allowedRoots={allowed_roots}
              onChanged={reload}
            />
          )}
        </Loaded>
      </AdminSection>
    </AdminPage>
  );
}

function WatchedFolders({
  sources,
  allowedRoots,
  onChanged,
}: {
  sources: Source[];
  allowedRoots: string[];
  onChanged: () => void;
}) {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { session } = useSession();
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  async function run(call: () => Promise<{ error?: unknown }>) {
    setBusy(true);
    setFailure(undefined);
    setNotice(false);
    try {
      const r = await call();
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else {
        setNotice(true);
        onChanged();
        return true;
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
    return false;
  }
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const added = await run(() =>
      api.POST("/api/admin/sources", {
        params: { header: mutation(session?.csrf_token) },
        body: {
          name: String(data.get("name")),
          path: String(data.get("path")),
        },
      }),
    );
    if (added) form.reset();
  }
  function action(source: Source, kind: "scan" | "disable") {
    const params = {
      path: { id: source.id },
      header: mutation(session?.csrf_token),
    };
    void run(() =>
      kind === "scan"
        ? api.POST("/api/admin/sources/{id}/scan", { params, body: {} })
        : api.DELETE("/api/admin/sources/{id}", { params }),
    );
  }
  return (
    <>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {notice && <StatusNotice>{t("folders.saved")}</StatusNotice>}
      {sources.length === 0 ? (
        <EmptyState>{t("folders.empty")}</EmptyState>
      ) : (
        <ItemList label={t("folders.title")}>
          {sources.map((source) => (
            <ItemRow
              key={source.id}
              name={source.name}
              meta={
                <>
                  <p className="break-all">{source.path}</p>
                  <p>
                    {t("folders.lastScan", {
                      date: source.last_scan_at
                        ? formatDate(source.last_scan_at)
                        : t("folders.never"),
                    })}
                  </p>
                  {source.health_message && (
                    <p role="status">{source.health_message}</p>
                  )}
                </>
              }
              status={
                <StatusPill
                  tone={source.enabled ? HEALTH_TONES[source.health] : "idle"}
                >
                  {source.enabled
                    ? t(`folders.health.${source.health}`)
                    : t("folders.disabled")}
                </StatusPill>
              }
              action={
                <>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || !source.enabled}
                      onClick={() => action(source, "scan")}
                      className={buttonClass()}
                    >
                      {t("folders.scan")}
                    </button>
                    {source.enabled && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => action(source, "disable")}
                        className={buttonClass()}
                      >
                        {t("folders.disable")}
                      </button>
                    )}
                  </div>
                  {/* On its own line, below the folder it belongs to. */}
                  <div className="flex w-full flex-col gap-2">
                    <SourceRules id={source.id} />
                  </div>
                </>
              }
            />
          ))}
        </ItemList>
      )}
      {allowedRoots.length > 0 && (
        <AdvancedSettings label={t("folders.addTitle")}>
          <p className="break-words text-mute">
            {t("folders.roots", { roots: allowedRoots.join(", ") })}
          </p>
          <form onSubmit={add} className="flex max-w-md flex-col gap-3">
            <Field
              label={t("folders.name")}
              name="name"
              required
              maxLength={80}
            />
            <Field
              label={t("folders.path")}
              name="path"
              required
              maxLength={4096}
            />
            <div>
              <button disabled={busy} className={buttonClass()}>
                {t("folders.add")}
              </button>
            </div>
          </form>
        </AdvancedSettings>
      )}
    </>
  );
}

const summaryClass =
  "min-h-11 cursor-pointer py-3 font-medium md:min-h-9 md:py-2";

function SourceRules({ id }: { id: number }) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [failure, setFailure] = useState<string>();
  const [invalidSelection, setInvalidSelection] = useState(false);
  const [busy, setBusy] = useState(false);
  const [correctedSkipped, setCorrectedSkipped] = useState(0);
  const [notice, setNotice] = useState(false);
  const [rule, setRule] =
    useState<components["schemas"]["MicrophoneSourceRule"]>();
  const [people, setPeople] = useState<components["schemas"]["Person"][]>([]);
  const [track, setTrack] = useState("");
  const [person, setPerson] = useState("");
  const [newPerson, setNewPerson] = useState("");
  const [criterion, setCriterion] = useState<"index" | "title" | "both">(
    "index",
  );
  // A new attempt forgets the outcome of the previous one.
  function reset() {
    setFailure(undefined);
    setInvalidSelection(false);
    setNotice(false);
    setCorrectedSkipped(0);
  }
  async function loadMicrophone() {
    reset();
    try {
      const [a, b] = await Promise.all([
        api.GET("/api/admin/sources/{id}/microphone-track", {
          params: { path: { id } },
        }),
        api.GET("/api/persons"),
      ]);
      if (a.data && b.data) {
        setRule(a.data);
        setPeople(b.data.items);
      } else setFailure(errorCode(a.error ?? b.error) ?? "unknown");
    } catch {
      setFailure("unavailable");
    }
  }
  async function audio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    reset();
    const f = new FormData(e.currentTarget);
    const num = (key: string) => {
      const v = String(f.get(key) ?? "").trim();
      return v ? Number(v) : undefined;
    };
    try {
      const r = await api.PUT("/api/admin/sources/{id}/audio-track-rule", {
        params: { path: { id }, header: mutation(session?.csrf_token) },
        body: {
          title: String(f.get("title") ?? "").trim() || undefined,
          language: String(f.get("language") ?? "").trim() || undefined,
          channel_layout: String(f.get("layout") ?? "").trim() || undefined,
          channels: num("channels"),
          fallback_audio_stream_index: num("fallback"),
        },
      });
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else if (r.data) {
        setCorrectedSkipped(r.data.corrected_clips_skipped);
        setNotice(true);
      }
    } catch {
      setFailure("unavailable");
    }
  }
  async function microphone(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    reset();
    const selected = rule?.detected_tracks.find(
      (item) => String(item.audio_stream_index) === track,
    );
    if (!selected || (criterion !== "index" && !selected.title)) {
      setInvalidSelection(true);
      return;
    }
    setBusy(true);
    try {
      let personId = Number(person);
      if (newPerson.trim()) {
        const created = await api.POST("/api/persons", {
          params: { header: mutation(session?.csrf_token) },
          body: { display_name: newPerson.trim() },
        });
        if (!created.data) {
          setFailure(errorCode(created.error) ?? "unknown");
          return;
        }
        personId = created.data.id;
        setPerson(String(personId));
        setPeople((old) => [...old, created.data]);
        setNewPerson("");
      }
      if (!personId) {
        setInvalidSelection(true);
        return;
      }
      const r = await api.PUT("/api/admin/sources/{id}/microphone-track", {
        params: { path: { id }, header: mutation(session?.csrf_token) },
        body: {
          ...(criterion !== "title" && {
            audio_stream_index: selected.audio_stream_index,
          }),
          ...(criterion !== "index" && { title: selected.title }),
          person_id: personId,
        },
      });
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else if (r.data) {
        setRule(r.data);
        setNotice(true);
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    reset();
    try {
      const r = await api.DELETE("/api/admin/sources/{id}/microphone-track", {
        params: { path: { id }, header: mutation(session?.csrf_token) },
      });
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else if (r.data) {
        setRule(r.data);
        setNotice(true);
      }
    } catch {
      setFailure("unavailable");
    }
  }
  return (
    <>
      <details>
        <summary className={summaryClass}>{t("folders.audio")}</summary>
        <form onSubmit={audio} className="flex max-w-md flex-col gap-3 py-3">
          <Field name="title" label={t("folders.trackTitle")} />
          <Field name="language" label={t("folders.language")} />
          <Field name="layout" label={t("folders.layout")} />
          <Field
            name="channels"
            label={t("folders.channels")}
            type="number"
            min={1}
          />
          <Field
            name="fallback"
            label={t("folders.fallback")}
            type="number"
            min={0}
          />
          <div>
            <button className={buttonClass()}>{t("folders.saveRule")}</button>
          </div>
        </form>
      </details>
      <details
        onToggle={(e) => {
          if (e.currentTarget.open && !rule) void loadMicrophone();
        }}
      >
        <summary className={summaryClass}>{t("folders.microphone")}</summary>
        {rule && (
          <div className="flex flex-col gap-3 py-3">
            <p>
              {rule.rule
                ? t("folders.designated", {
                    person: rule.rule.person.display_name,
                  })
                : t("folders.noMicrophone")}
            </p>
            {rule.detected_tracks.length === 0 ? (
              <p>{t("folders.noTracks")}</p>
            ) : (
              <form
                onSubmit={microphone}
                className="flex max-w-md flex-col gap-3"
              >
                <label>
                  {t("folders.track")}
                  <select
                    required
                    value={track}
                    onChange={(e) => setTrack(e.target.value)}
                    className="snitch-select"
                  >
                    <option value="">{t("folders.choose")}</option>
                    {rule.detected_tracks.map((x, i) => (
                      <option key={i} value={x.audio_stream_index}>
                        {x.audio_stream_index} · {x.title} · {x.language}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset className="flex flex-col gap-2">
                  <legend>{t("folders.matchBy")}</legend>
                  {(["index", "title", "both"] as const).map((value) => (
                    <label
                      key={value}
                      className="flex min-h-11 items-center gap-2"
                    >
                      <input
                        type="radio"
                        name={`criterion-${id}`}
                        checked={criterion === value}
                        onChange={() => setCriterion(value)}
                      />
                      {t(`folders.match.${value}`)}
                    </label>
                  ))}
                </fieldset>
                <label>
                  {t("folders.person")}
                  <select
                    value={person}
                    onChange={(e) => {
                      setPerson(e.target.value);
                      setNewPerson("");
                    }}
                    className="snitch-select"
                  >
                    <option value="">{t("folders.choose")}</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.display_name}
                      </option>
                    ))}
                  </select>
                </label>
                <Field
                  label={t("folders.newPerson")}
                  value={newPerson}
                  maxLength={120}
                  onChange={(e) => {
                    setNewPerson(e.target.value);
                    if (e.target.value) setPerson("");
                  }}
                />
                <div>
                  <button disabled={busy} className={buttonClass()}>
                    {t("folders.saveRule")}
                  </button>
                </div>
              </form>
            )}
            {rule.rule && (
              <div>
                <button
                  type="button"
                  onClick={() => void remove()}
                  className={buttonClass()}
                >
                  {t("folders.remove")}
                </button>
              </div>
            )}
          </div>
        )}
      </details>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {invalidSelection && (
        <ErrorAlert>{t("folders.invalidSelection")}</ErrorAlert>
      )}
      {correctedSkipped > 0 && (
        <StatusNotice>
          {t("folders.correctedSkipped", { count: correctedSkipped })}
        </StatusNotice>
      )}
      {notice && <StatusNotice>{t("folders.saved")}</StatusNotice>}
    </>
  );
}
