import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import type { components } from "../../../api.gen";
import { StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import {
  AdminPage,
  AdminSection,
  DiagnosticNotice,
  Fact,
  Facts,
} from "../AdminPage";
import { ApplyToWorkers } from "./ApplyToWorkers";
import { FingerprintTransition } from "./FingerprintTransition";
import { ModelsByWorker, type Row } from "./ModelsByWorker";
import { OrderHistory } from "./OrderHistory";
import { VoiceAdvanced } from "./VoiceAdvanced";
import { VoiceAutomation } from "./VoiceAutomation";
import { VoiceCatalogue, VoiceReferenceDetails } from "./VoiceCatalogue";
import { VoiceHuggingFace } from "./VoiceHuggingFace";
import { VoiceInventory } from "./VoiceInventory";
import { VoiceModelAdd } from "./VoiceModelAdd";
import { VoiceTabs } from "./VoiceTabs";
import { installKinds, modelKinds, type Catalogue } from "./VoiceModelUI";
import { WorkerEngines } from "./WorkerEngines";

type Props = {
  catalogue: Catalogue;
  workers: Row[];
  overview: components["schemas"]["VoiceOverview"];
  eligibility: components["schemas"]["VoiceEligibility"];
  scoreMode: components["schemas"]["VoiceScoreMode"];
  matching: components["schemas"]["VoiceMatchingSettings"];
  accuracy: components["schemas"]["VoiceAccuracy"];
  onChanged: () => void;
  /** Shown under the title. */
  notice?: ReactNode;
};

/** The parts of the screen, in the order of the tabs; the first one needs no address parameter. */
const tabs = [
  ["workers", "voiceWorkspace.workers"],
  ["catalogue", "voiceWorkspace.catalogue"],
  ["engines", "voiceWorkspace.engines"],
  ["identification", "voiceWorkspace.settings"],
  ["access", "voiceWorkspace.access"],
  ["history", "voiceWorkspace.history"],
] as const;
type Tab = (typeof tabs)[number][0];

/** What voice processing uses and what needs action, then one tab per thing to manage. */
export function VoiceWorkspace({
  catalogue,
  workers,
  overview,
  eligibility,
  scoreMode,
  matching,
  accuracy,
  onChanged,
  notice,
}: Props) {
  const { t } = useI18n();
  const { user } = useSession();
  const canEdit = user !== null && isSuperAdministrator(user);
  const [params, setParams] = useSearchParams();
  const tab =
    tabs.find(([key]) => key === params.get("view"))?.[0] ?? "workers";
  const [selected, setSelected] = useState<string[]>([]);
  const [applying, setApplying] = useState<{ modelId?: string }>();
  const [details, setDetails] = useState<string>();
  const [transition, setTransition] = useState<string>();
  const [historyWorker, setHistoryWorker] = useState("");
  const [added, setAdded] = useState<string>();

  function changeTab(value: Tab) {
    setAdded(undefined);
    setParams((p) => {
      if (value === "workers") p.delete("view");
      else p.set("view", value);
      return p;
    });
  }
  function openHistory(workerId: string) {
    setHistoryWorker(workerId);
    changeTab("history");
    // The button pressed goes away with its tab: the focus follows to the one opened.
    document.getElementById("voice-tab-history")?.focus();
  }
  const chosen = catalogue.models.find((m) => m.id === details);

  return (
    <AdminPage
      title={t("admin.screens.voice")}
      lead={t("voiceWorkspace.lead")}
      action={
        canEdit && (
          <VoiceModelAdd
            onAdded={(model) => {
              changeTab("catalogue");
              setAdded(model);
              onChanged();
            }}
          />
        )
      }
    >
      {notice}
      {added && (
        <StatusNotice>
          {t("voiceModels.add.added", { model: added })}
        </StatusNotice>
      )}
      <VoiceDiagnosis
        workers={workers}
        overview={overview}
        suspended={
          accuracy.auto_enabled &&
          !!accuracy.calibration.group &&
          !accuracy.calibration.thresholds
        }
      />
      <FingerprintTransition
        catalogue={catalogue}
        target={transition}
        onClose={() => setTransition(undefined)}
        onChanged={onChanged}
        onPrepare={(modelId) => setApplying({ modelId })}
      />
      <Production
        catalogue={catalogue}
        overview={overview}
        automatic={accuracy.auto_enabled}
      />
      <VoiceTabs
        id="voice-tab"
        label={t("admin.screens.voice")}
        tabs={tabs.map(([key, label]) => ({ key, label: t(label) }))}
        current={tab}
        onChange={changeTab}
      />
      <div
        role="tabpanel"
        id="voice-tab-panel"
        aria-labelledby={`voice-tab-${tab}`}
        tabIndex={0}
        // The strip of tabs already draws the line of the first section.
        className="flex flex-col gap-5 [&>section:first-child]:border-t-0 [&>section:first-child]:pt-0"
      >
        {tab === "workers" && (
          <>
            <AdminSection
              title={t("voiceModels.byWorker.title")}
              action={
                <button
                  type="button"
                  className={buttonClass()}
                  onClick={() => setApplying({})}
                >
                  {t("voiceModels.byWorker.applyMany")}
                </button>
              }
            >
              <p className="text-mute">
                {selected.length
                  ? t("voiceWorkspace.selected", { count: selected.length })
                  : t("voiceWorkspace.desiredHint")}
              </p>
              <ModelsByWorker
                catalogue={catalogue}
                workers={workers}
                selected={selected}
                onSelected={setSelected}
                onChanged={onChanged}
                onHistory={openHistory}
                onInspect={setDetails}
                onTransition={setTransition}
              />
              <p className="text-mute">{t("voiceWorkspace.separationHint")}</p>
            </AdminSection>
            <VoiceInventory overview={overview} />
          </>
        )}
        {tab === "catalogue" && (
          <VoiceCatalogue
            catalogue={catalogue}
            onInspect={setDetails}
            onDeploy={(modelId) => setApplying({ modelId })}
          />
        )}
        {tab === "engines" && <WorkerEngines />}
        {tab === "identification" && (
          <>
            <VoiceAutomation accuracy={accuracy} onChanged={onChanged} />
            <VoiceAdvanced
              eligibility={eligibility}
              scoreMode={scoreMode}
              matching={matching}
              accuracy={accuracy}
              onChanged={onChanged}
            />
          </>
        )}
        {tab === "access" && <VoiceHuggingFace />}
        {tab === "history" && (
          <OrderHistory
            workers={workers}
            workerId={historyWorker}
            onWorkerChange={setHistoryWorker}
          />
        )}
      </div>
      {applying && (
        <ApplyToWorkers
          open
          onClose={() => {
            setApplying(undefined);
            onChanged();
          }}
          workers={workers}
          catalogue={catalogue}
          kinds={installKinds}
          initialModelId={applying.modelId}
          initialWorkerIds={selected}
          onChanged={onChanged}
        />
      )}
      {chosen && (
        <VoiceReferenceDetails
          key={chosen.id}
          model={chosen}
          canEdit={canEdit}
          onClose={() => setDetails(undefined)}
          onChanged={onChanged}
          onDeploy={() => {
            setDetails(undefined);
            setApplying({ modelId: chosen.id });
          }}
          onTransition={() => {
            setDetails(undefined);
            setTransition(chosen.id);
          }}
        />
      )}
    </AdminPage>
  );
}

/** What stops or delays voice jobs, each with where to act; the cause is on the row of the Worker. */
function VoiceDiagnosis({
  workers,
  overview,
  suspended,
}: {
  workers: Row[];
  overview: Props["overview"];
  /** Automatic attribution is on, but no thresholds let it act. */
  suspended: boolean;
}) {
  const { t } = useI18n();
  const cells = workers.flatMap((worker) =>
    worker.models.map((cell) => ({ worker: worker.name, cell })),
  );
  const failed = cells.filter(({ cell }) => cell.state === "failed");
  const blocked = cells.filter(({ cell }) => cell.blocked);
  const offline = overview.workers.filter((w) => !w.connected).length;
  const lines = [
    ...failed.map(({ worker, cell }) =>
      t("voiceScreen.failedOn", { worker, model: cell.label || cell.repo }),
    ),
    ...blocked.map(({ worker, cell }) =>
      t("voiceScreen.blockedOn", { worker, model: cell.label || cell.repo }),
    ),
  ];
  if (overview.workers_total === 0) lines.push(t("voiceScreen.noWorker"));
  else {
    if (overview.workers_voice_ready === 0)
      lines.push(t("voiceScreen.noneReady"));
    if (offline > 0) lines.push(t("voiceScreen.offline", { count: offline }));
  }
  if (overview.pending_voice_jobs > 0)
    lines.push(
      t("voiceScreen.pending", { count: overview.pending_voice_jobs }),
    );
  if (suspended) lines.push(t("voiceScreen.autoSuspended"));
  if (lines.length === 0) return null;
  return (
    <DiagnosticNotice tone={failed.length > 0 ? "bad" : "warn"}>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </DiagnosticNotice>
  );
}

/** What voice processing uses today. */
function Production({
  catalogue,
  overview,
  automatic,
}: {
  catalogue: Catalogue;
  overview: Props["overview"];
  automatic: boolean;
}) {
  const { t } = useI18n();
  return (
    <AdminSection title={t("voiceWorkspace.production")}>
      <Facts>
        {modelKinds.map((kind) => {
          const model = catalogue.models.find(
            (m) => m.kind === kind && m.active,
          );
          return (
            <Fact key={kind} label={t(`voiceModels.byWorker.type.${kind}`)}>
              {model?.label ||
                model?.repo ||
                (kind === "diarization" || kind === "fingerprint"
                  ? overview.active_models[kind]
                  : t("voiceWorkspace.separationNoProduction"))}
            </Fact>
          );
        })}
        <Fact label={t("voiceInventory.ready")}>
          {overview.workers_voice_ready}/{overview.workers_total}
        </Fact>
        <Fact label={t("voiceAdmin.automation")}>
          <StatusPill tone={automatic ? "ok" : "idle"}>
            {t(automatic ? "voiceAdmin.enabled" : "voiceAdmin.disabled")}
          </StatusPill>
        </Fact>
      </Facts>
    </AdminSection>
  );
}
