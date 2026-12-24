import { WifiOff } from "lucide-react";
import type { components } from "../../../api.gen";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { AdminSection, EmptyState, ItemList, ItemRow } from "../AdminPage";

export type Overview = components["schemas"]["VoiceOverview"];
type Row = Overview["workers"][number];
type Model = Row["diarization"];

const tones: Record<Row["voice_state"], PillTone> = {
  ready: "ok",
  untested: "idle",
  unavailable: "bad",
  models_missing: "warn",
};

/** What each Worker really reports about the voice models: never typed by an administrator. */
export function VoiceInventory({ overview }: { overview: Overview }) {
  const { t } = useI18n();
  const model = (value: Model) =>
    value
      ? `${value.model}${value.version ? ` @ ${value.version}` : ""}`
      : t("voiceInventory.none");
  return (
    <AdminSection title={t("voiceInventory.title")}>
      <p className="text-mute">{t("voiceInventory.hint")}</p>
      {overview.workers_total === 0 ? (
        <EmptyState>{t("voiceInventory.empty")}</EmptyState>
      ) : (
        <ItemList label={t("voiceInventory.title")}>
          {overview.workers.map((worker) => (
            <ItemRow
              key={worker.id}
              name={worker.name}
              meta={
                <>
                  <p className="break-all">
                    {t("admin.fact", {
                      label: t("voiceInventory.diarization"),
                      value: model(worker.diarization),
                    })}
                  </p>
                  <p className="break-all">
                    {t("admin.fact", {
                      label: t("voiceInventory.fingerprint"),
                      value: model(worker.fingerprint),
                    })}
                  </p>
                  {worker.voice_state === "models_missing" && (
                    <p>
                      {t("voiceInventory.missing", {
                        model: overview.active_models.diarization,
                      })}
                    </p>
                  )}
                  {worker.cause_code && (
                    <p className="text-bad-fg">
                      {t("voiceInventory.cause", { code: worker.cause_code })}
                    </p>
                  )}
                </>
              }
              status={
                <div className="flex flex-wrap gap-1.5">
                  {!worker.connected && (
                    <StatusPill tone="idle" icon={WifiOff}>
                      {t("voiceInventory.offline")}
                    </StatusPill>
                  )}
                  <StatusPill tone={tones[worker.voice_state]}>
                    {t(`voiceInventory.state.${worker.voice_state}`)}
                  </StatusPill>
                </div>
              }
            />
          ))}
        </ItemList>
      )}
    </AdminSection>
  );
}
