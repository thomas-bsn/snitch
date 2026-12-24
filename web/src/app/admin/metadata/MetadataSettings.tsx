import { useState } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { failure as failed, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { AdminPage, AdminSection, Loaded, SettingRow } from "../AdminPage";
import zones from "./zones.json";

type Location = { country: string; timezone: string };

const countries = zones as Record<string, string[]>;
const allZones = Array.from(new Set(Object.values(countries).flat())).sort();

const loadLocation = () =>
  guard<Location>(async () => {
    const r = await api.GET("/api/admin/metadata-location");
    return r.data ? { ok: true, value: r.data } : failed(r.error);
  });

/** The Dates and time zone screen: the zone that dates the clips, and the clips already there. */
export function MetadataTab() {
  const { t } = useI18n();
  return (
    <AdminPage title={t("admin.screens.metadata")} lead={t("metadata.explain")}>
      <MetadataSettings reprocess />
    </AdminPage>
  );
}

/** The country and the time zone, in the administration and in the setup wizard. */
export function MetadataSettings({
  onSaved,
  reprocess = false,
}: {
  onSaved?: () => void;
  reprocess?: boolean;
}) {
  const { state, set, reload } = useLoaded(loadLocation);
  return (
    <Loaded state={state} onRetry={reload}>
      {(saved) => (
        <LocationForm
          saved={saved}
          onSaved={(location) => {
            set(location);
            onSaved?.();
          }}
          reprocess={reprocess}
        />
      )}
    </Loaded>
  );
}

function LocationForm({
  saved,
  onSaved,
  reprocess,
}: {
  saved: Location;
  onSaved: (location: Location) => void;
  reprocess: boolean;
}) {
  const { t, error, language } = useI18n();
  const { session } = useSession();
  const [country, setCountry] = useState(saved.country);
  const [zone, setZone] = useState(saved.timezone);
  const [notice, setNotice] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  const names = new Intl.DisplayNames([language], { type: "region" });
  const options = Object.keys(countries).sort((a, b) =>
    (names.of(a) ?? a).localeCompare(names.of(b) ?? b, language),
  );
  async function save() {
    setBusy(true);
    setNotice(undefined);
    setFailure(undefined);
    const location = { country, timezone: zone };
    const result = await guard(async () => {
      const r = await api.PUT("/api/admin/metadata-location", {
        params: { header: mutation(session?.csrf_token) },
        body: location,
      });
      return r.response.ok ? { ok: true, value: null } : failed(r.error);
    });
    setBusy(false);
    if (!result.ok) return setFailure(result.code);
    setNotice(t("metadata.saved"));
    onSaved(location);
  }
  return (
    <>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div>
          <SettingRow label={t("metadata.country")}>
            {(field) => (
              <select
                {...field}
                value={country}
                disabled={busy}
                onChange={(e) => {
                  const value = e.target.value;
                  setCountry(value);
                  setZone(countries[value]?.[0] ?? "");
                }}
                className="snitch-select"
              >
                <option value="">{t("metadata.choose")}</option>
                {options.map((c) => (
                  <option key={c} value={c}>
                    {names.of(c) ?? c}
                  </option>
                ))}
              </select>
            )}
          </SettingRow>
          <SettingRow label={t("metadata.timezone")}>
            {(field) => (
              <select
                {...field}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="snitch-select"
                disabled={busy || !country}
              >
                {!zone && <option value="">—</option>}
                {Array.from(
                  new Set([...(countries[country] ?? []), ...allZones]),
                ).map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            )}
          </SettingRow>
        </div>
        {notice && <StatusNotice>{notice}</StatusNotice>}
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
        <div>
          <button
            className={buttonClass("primary")}
            disabled={busy || !country || !zone}
          >
            {t("metadata.save")}
          </button>
        </div>
      </form>
      {reprocess && (
        <Reprocess
          busy={busy}
          setBusy={setBusy}
          disabled={
            !zone || country !== saved.country || zone !== saved.timezone
          }
          onStart={() => setNotice(undefined)}
        />
      )}
    </>
  );
}

/** Dates the clips already there with the saved zone, page after page. */
function Reprocess({
  busy,
  setBusy,
  disabled,
  onStart,
}: {
  /** Shared with the form: the server reads the saved zone again for each clip. */
  busy: boolean;
  setBusy: (busy: boolean) => void;
  disabled: boolean;
  onStart: () => void;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [progress, setProgress] = useState<string>();
  const [failure, setFailure] = useState<string>();
  async function run() {
    setConfirm(false);
    onStart();
    setBusy(true);
    setProgress(undefined);
    setFailure(undefined);
    let after = 0;
    let updated = 0;
    let unavailable = 0;
    try {
      while (true) {
        const { response, data, error } = await api.POST(
          "/api/admin/clip-metadata/reprocess",
          {
            params: { header: mutation(session?.csrf_token), query: { after } },
          },
        );
        if (!response.ok || !data) {
          setFailure(errorCode(error) ?? "unknown");
          break;
        }
        updated += data.updated;
        unavailable += data.unavailable;
        setProgress(t("metadata.result", { updated, unavailable }));
        if (data.done) break;
        if (data.next <= after) {
          setFailure("unknown");
          break;
        }
        after = data.next;
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminSection title={t("metadata.existing")}>
      <p className="max-w-2xl text-mute">{t("metadata.reprocessHelp")}</p>
      {progress && <StatusNotice>{progress}</StatusNotice>}
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      <div>
        <button
          type="button"
          className={buttonClass()}
          onClick={() => setConfirm(true)}
          disabled={disabled || busy}
        >
          {t("metadata.reprocess")}
        </button>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("metadata.confirmTitle")}
        cancelLabel={t("metadata.cancel")}
        confirmLabel={t("metadata.confirmAction")}
        onConfirm={() => void run()}
      >
        <p>{t("metadata.confirm")}</p>
      </ConfirmDialog>
    </AdminSection>
  );
}
