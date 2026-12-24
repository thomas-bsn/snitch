import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { CircleDashed, Loader } from "lucide-react";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { useNumberFormats } from "../../useNumberFormats";
import type { MessageKey } from "../../i18n/messages";
import {
  AdminPage,
  AdminSection,
  DiagnosticNotice,
  EmptyState,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";
import {
  EXECUTABLE_STAGES,
  chainLabel,
  isRunning,
  loadDiarizationModels,
  loadFingerprintModels,
  loadTranscriptionModels,
  loadRun,
  loadRuns,
  type Model,
  type Run,
  type RunResult,
} from "./api";
import { dateTime, decimal, elapsed, percent } from "./format";
import { InfoTip } from "./InfoTip";
import { MetricTable } from "./MetricTable";
import { columnsOf, primaryOf, type Column } from "./stageMetrics";
import { ActivationDialog, type ActivationStage } from "./ActivationDialog";
import { ModelCosts, SeparationReport } from "./SeparationReport";

/** Static class names, so the stylesheet keeps them: a series is always drawn with a label too. */
const SERIES = ["bg-series-1", "bg-series-2", "bg-series-3", "bg-series-4"];

function labelOf(models: Model[], id: string, repo?: string) {
  return models.find((m) => m.id === id)?.label ?? repo ?? id;
}

/** A result's name: a model, or for the end-to-end stage its chain, "diarization + transcription". */
function resultLabel(
  run: Pick<Run, "stage" | "chains">,
  models: Model[],
  x: Pick<RunResult, "model_id" | "model">,
) {
  const chain =
    run.stage === "e2e"
      ? run.chains.find((c) => c.id === x.model_id)
      : undefined;
  if (!chain) return labelOf(models, x.model_id, x.model);
  const pair = chainLabel(
    labelOf(models, chain.diarization_model_id),
    chain.transcription_model,
  );
  // A chain with separation is told from the same pair without it.
  return chain.separation_model_id
    ? `${pair} + ${labelOf(models, chain.separation_model_id)}`
    : pair;
}

/** A run is told by what it measures and on which corpus. */
const runTitle = (
  t: ReturnType<typeof useI18n>["t"],
  run: Pick<Run, "stage" | "dataset_name">,
) =>
  `${t(`benchmark.run.stageNames.${run.stage}` as MessageKey)} · ${run.dataset_name}`;

function RunState({ status }: { status: Run["status"] }) {
  const { t } = useI18n();
  const label = t(`benchmark.results.states.${status}` as MessageKey);
  const tone = {
    completed: "ok",
    failed: "bad",
    running: "busy",
    cancelled: "idle",
  } as const;
  const icon = { running: Loader, cancelled: CircleDashed }[
    status as "running" | "cancelled"
  ];
  return (
    <StatusPill tone={tone[status]} icon={icon}>
      {label}
    </StatusPill>
  );
}

/** The results of the benchmarks: the best model of a stage, the history, and the detail of one run. */
export function BenchmarkResultsPage() {
  const [params] = useSearchParams();
  const run = Number(params.get("run"));
  return Number.isInteger(run) && run > 0 ? (
    <RunDetail id={run} />
  ) : (
    <Overview />
  );
}

function Overview() {
  const { t, language } = useI18n();
  const runs = useLoaded(loadRuns);
  const fingerprintModels = useLoaded(loadFingerprintModels);
  const transcriptionModels = useLoaded(loadTranscriptionModels);
  const diarizationModels = useLoaded(loadDiarizationModels);
  const listOf = (m: typeof fingerprintModels) =>
    m.state.status === "ready" ? m.state.value.models : [];
  // The models of each stage, so the one in production is told within its own stage.
  const byStage = {
    fingerprint: listOf(fingerprintModels),
    transcription: listOf(transcriptionModels),
    diarization: listOf(diarizationModels),
    e2e: [] as Model[], // a chain has no model in production to be told from
  };
  const catalogue = Object.values(byStage).flat();

  const comparedIn = (r: Run) =>
    r.stage === "e2e"
      ? r.chains.map((c) =>
          chainLabel(
            labelOf(catalogue, c.diarization_model_id),
            c.transcription_model,
          ),
        )
      : r.model_ids.map((id) => labelOf(catalogue, id));

  return (
    <AdminPage
      title={t("admin.screens.benchmarkResults")}
      lead={t("benchmark.results.lead")}
    >
      <Loaded
        state={runs.state}
        loading={t("benchmark.results.loading")}
        onRetry={runs.reload}
      >
        {({ runs: list }) => (
          <>
            <AdminSection title={t("benchmark.results.summaryTitle")}>
              <p className="text-mute">{t("benchmark.results.summaryLead")}</p>
              <ItemList label={t("benchmark.results.summaryTitle")}>
                {EXECUTABLE_STAGES.map((stage) => (
                  <StageSummary
                    key={stage}
                    stage={stage}
                    runs={list}
                    catalogue={catalogue}
                    stageModels={byStage[stage]}
                  />
                ))}
              </ItemList>
            </AdminSection>
            <AdminSection title={t("benchmark.results.history")}>
              <p className="text-mute">{t("benchmark.results.historyLead")}</p>
              {list.length === 0 ? (
                <EmptyState>{t("benchmark.results.empty")}</EmptyState>
              ) : (
                <ItemList label={t("benchmark.results.history")}>
                  {list.map((r) => (
                    <ItemRow
                      key={r.id}
                      name={runTitle(t, r)}
                      meta={
                        <>
                          <p>{comparedIn(r).join(", ")}</p>
                          <p>
                            {dateTime(language, r.created_at)} · {r.author_name}
                          </p>
                        </>
                      }
                      status={
                        <div className="flex flex-wrap gap-1">
                          <RunState status={r.status} />
                          {r.results.some((x) => x.state === "partial") && (
                            <StatusPill tone="warn">
                              {t("benchmark.results.partial")}
                            </StatusPill>
                          )}
                        </div>
                      }
                      action={
                        <Link
                          className={buttonClass()}
                          to={`/admin/benchmark/results?run=${r.id}`}
                        >
                          {t("benchmark.results.detail")}
                          <span className="sr-only">
                            {" "}
                            · {runTitle(t, r)},{" "}
                            {dateTime(language, r.created_at)}
                          </span>
                        </Link>
                      }
                    />
                  ))}
                </ItemList>
              )}
            </AdminSection>
          </>
        )}
      </Loaded>
    </AdminPage>
  );
}

function RunDetail({ id }: { id: number }) {
  const { t, language } = useI18n();
  const [activating, setActivating] = useState<{
    model: string;
    label: string;
  }>();
  // A stable loader: a new function at each render would reload without end.
  const loadThisRun = useCallback(() => loadRun(id), [id]);
  const loader = useLoaded(loadThisRun);
  const fingerprintModels = useLoaded(loadFingerprintModels);
  const transcriptionModels = useLoaded(loadTranscriptionModels);
  const diarizationModels = useLoaded(loadDiarizationModels);
  const catalogue = [
    fingerprintModels,
    transcriptionModels,
    diarizationModels,
  ].flatMap((m) => (m.state.status === "ready" ? m.state.value.models : []));
  const run = loader.state.status === "ready" ? loader.state.value : undefined;
  const { reload } = loader;
  // The model in production may have changed: read the catalogue again.
  const reloadModels = () => {
    fingerprintModels.reload();
    transcriptionModels.reload();
    diarizationModels.reload();
  };
  // A boolean, not the run: a new object at each read would tear the timer down and set it up again every time.
  const running = run ? isRunning(run) : false;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(reload, 3000);
    return () => clearInterval(timer);
  }, [running, reload]);

  const back = {
    to: "/admin/benchmark/results",
    label: t("benchmark.results.back"),
  };
  if (loader.state.status !== "ready")
    return (
      <AdminPage title={t("admin.screens.benchmarkResults")} back={back}>
        {loader.state.status === "failed" &&
        loader.state.code === "not_found" ? (
          <ErrorAlert>{t("benchmark.results.notFound")}</ErrorAlert>
        ) : (
          <Loaded
            state={loader.state}
            loading={t("benchmark.results.loading")}
            onRetry={reload}
          >
            {() => null}
          </Loaded>
        )}
      </AdminPage>
    );
  const data = loader.state.value;
  const comparable = data.results.filter((x) => x.state === "complete");
  const label = (x: RunResult) => resultLabel(data, catalogue, x);
  const bestOf = (c: Column) => {
    const values = comparable
      .map((x) => c.best?.value(x))
      .filter((v): v is number => typeof v === "number");
    if (!c.best || values.length < 2) return undefined;
    return c.best.low ? Math.min(...values) : Math.max(...values);
  };
  const partial = data.results.filter((x) => x.state === "partial");
  const columns = columnsOf(data.stage);
  // Only a finished run of a stage whose model production can change from here: the fingerprint has its transition.
  const canActivate =
    data.status === "completed" &&
    (data.stage === "transcription" || data.stage === "diarization");
  const primary = primaryOf(data.stage);
  const scale = Math.max(
    ...data.results.map((x) => primary.value(x) ?? 0),
    0.01,
  );

  return (
    <AdminPage
      title={runTitle(t, data)}
      lead={`${dateTime(language, data.created_at)} · ${data.author_name}`}
      status={<RunState status={data.status} />}
      back={back}
    >
      {data.scoring && <ScoringSummary scoring={data.scoring} />}
      {isRunning(data) && (
        <StatusNotice>{t("benchmark.results.waiting")}</StatusNotice>
      )}
      {data.status === "failed" && (
        <DiagnosticNotice tone="bad" role="alert">
          <p>{t("benchmark.results.failedNote")}</p>
        </DiagnosticNotice>
      )}
      {partial.map((x) => (
        <DiagnosticNotice key={x.model_id} tone="warn">
          <p>
            {t("benchmark.results.partialNote", {
              model: label(x),
              scored: x.items_scored,
              total: x.items_total,
            })}
          </p>
        </DiagnosticNotice>
      ))}
      {data.progress.errors.length > 0 && (
        <div>
          <h3 className="font-medium">{t("benchmark.results.taskErrors")}</h3>
          <ul className="list-none text-mute">
            {data.progress.errors.map((e) => (
              <li key={`${e.job_id}-${e.model_id}`}>
                #{e.job_id} · {labelOf(catalogue, e.model_id)} · {e.error}
              </li>
            ))}
          </ul>
        </div>
      )}
      {data.results.length > 0 && (
        <>
          <p
            role="note"
            className="rounded-lg bg-accent-soft px-3 py-2.5 text-accent-ink"
          >
            {data.stage === "transcription"
              ? t("benchmark.results.noteTranscription")
              : data.stage === "diarization"
                ? t("benchmark.results.noteDiarization")
                : data.stage === "e2e"
                  ? t("benchmark.results.noteE2e")
                  : t("benchmark.results.note")}
          </p>
          {data.stage !== "fingerprint" &&
            data.reference_sources.includes("production") && (
              <DiagnosticNotice tone="warn" role="note">
                <p>{t("benchmark.corpus.bias")}</p>
              </DiagnosticNotice>
            )}
          <AdminSection title={t("benchmark.results.comparison")}>
            <MetricTable label={t("benchmark.results.comparison")} wide>
              <thead>
                <tr className="text-xs text-mute uppercase">
                  <th scope="col" className="px-2 py-2 text-left">
                    {t("benchmark.results.model")}
                  </th>
                  {columns.map((c) => (
                    <th
                      key={c.metric}
                      scope="col"
                      className="px-2 py-2 text-right whitespace-nowrap"
                    >
                      {t(`benchmark.metrics.${c.metric}.name` as MessageKey)}
                      <InfoTip metric={c.metric} />
                    </th>
                  ))}
                  {canActivate && (
                    <th scope="col" className="px-2 py-2">
                      <span className="sr-only">
                        {t("benchmark.activation.button")}
                      </span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.results.map((x, i) => (
                  <tr key={x.model_id} className="border-t border-line">
                    <th
                      scope="row"
                      className="px-2 py-2.5 text-left font-semibold"
                    >
                      <span className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 size-2.5 shrink-0 rounded-sm ${SERIES[i % SERIES.length]}`}
                        />
                        <span>
                          {label(x)}
                          {x.state === "partial" && (
                            <StatusPill tone="warn">
                              {t("benchmark.results.partial")}
                            </StatusPill>
                          )}
                        </span>
                      </span>
                    </th>
                    {columns.map((c) => {
                      const value = c.best?.value(x);
                      const isBest =
                        x.state === "complete" &&
                        typeof value === "number" &&
                        value === bestOf(c);
                      return (
                        <td
                          key={c.metric}
                          className={`px-2 py-2.5 text-right tabular-nums ${isBest ? "font-bold" : ""}`}
                        >
                          {c.render(x, language)}
                          {isBest && <span aria-hidden="true"> ▲</span>}
                        </td>
                      );
                    })}
                    {canActivate && (
                      <td className="px-2 py-2.5 text-right">
                        {x.state === "complete" && (
                          <button
                            type="button"
                            className={buttonClass()}
                            onClick={() =>
                              setActivating({
                                model: x.model_id,
                                label: label(x),
                              })
                            }
                          >
                            {t("benchmark.activation.button")}
                            <span className="sr-only"> · {label(x)}</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </MetricTable>
            <p className="text-xs text-mute">
              {t("benchmark.results.bestMark")}{" "}
              {t("benchmark.results.tableNote")}
            </p>
          </AdminSection>

          <AdminSection
            title={
              data.stage === "transcription"
                ? t("benchmark.results.werChart")
                : data.stage === "diarization"
                  ? t("benchmark.results.derChart")
                  : data.stage === "e2e"
                    ? t("benchmark.results.cpwerChart")
                    : t("benchmark.results.eerChart")
            }
          >
            <ul className="flex list-none flex-col gap-3">
              {data.results.map((x, i) => (
                <li
                  key={x.model_id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(7rem,14rem)_1fr_4rem]"
                >
                  <span className="[overflow-wrap:anywhere]">{label(x)}</span>
                  <span
                    aria-hidden="true"
                    className="order-last col-span-2 h-4 overflow-hidden rounded border border-line bg-side sm:order-none sm:col-span-1"
                  >
                    <span
                      className={`block h-full ${SERIES[i % SERIES.length]}`}
                      style={{
                        width: `${((primary.value(x) ?? 0) / scale) * 100}%`,
                      }}
                    />
                  </span>
                  <strong className="text-right tabular-nums">
                    {percent(language, primary.value(x))}
                  </strong>
                </li>
              ))}
            </ul>
            <p className="text-xs text-mute">
              {t("benchmark.results.chartText")}
            </p>
          </AdminSection>

          <SeparationReport results={data.results} label={label} />
          <ModelCosts
            results={data.results}
            label={(id) => labelOf(catalogue, id)}
          />

          {data.stage === "fingerprint" && (
            <AdminSection title={t("benchmark.results.separation")}>
              <p className="text-mute">
                {t("benchmark.results.separationLead")}
              </p>
              <ul className="flex list-none flex-col gap-3">
                {data.results.map((x, i) => {
                  const impostor = x.metrics.impostor_mean_score ?? 0;
                  const genuine = x.metrics.genuine_mean_score ?? 0;
                  return (
                    <li
                      key={x.model_id}
                      className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(7rem,14rem)_1fr_9rem]"
                    >
                      <span>{label(x)}</span>
                      <span
                        aria-hidden="true"
                        className="relative h-4 rounded border border-line bg-side"
                      >
                        <span
                          className={`absolute top-0 h-full ${SERIES[i % SERIES.length]}`}
                          style={{
                            left: `${Math.max(0, impostor) * 100}%`,
                            width: `${Math.max(0, genuine - impostor) * 100}%`,
                          }}
                        />
                      </span>
                      <span className="tabular-nums sm:text-right">
                        {t("benchmark.results.impostor")}{" "}
                        {decimal(language, impostor)} →{" "}
                        {t("benchmark.results.genuine")}{" "}
                        {decimal(language, genuine)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </AdminSection>
          )}
        </>
      )}
      {activating &&
        (data.stage === "transcription" || data.stage === "diarization") && (
          <ActivationDialog
            stage={data.stage as ActivationStage}
            model={activating.model}
            label={activating.label}
            runId={data.id}
            onClose={() => {
              setActivating(undefined);
              reloadModels();
            }}
          />
        )}
      <AdminSection title={t("benchmark.results.next")}>
        <p className="text-mute">{t("benchmark.results.nextBody")}</p>
        <Link to="/admin/voice" className={`${buttonClass()} self-start`}>
          {t("benchmark.results.openVoice")}
        </Link>
      </AdminSection>
    </AdminPage>
  );
}

/**
 * How a fingerprint run was scored: the production score mode and eligibility rule it recorded, so a threshold
 * read in it is known to hold for production; a run older than them reads as the legacy centroid.
 */
function ScoringSummary({ scoring }: { scoring: NonNullable<Run["scoring"]> }) {
  const { t, language } = useI18n();
  const mode = t(
    `benchmark.results.scoring.modes.${scoring.score_mode}` as MessageKey,
  );
  const rule = scoring.eligibility_rule;
  const { seconds } = useNumberFormats();
  return (
    <p>
      <strong>{t("benchmark.results.scoring.title")}</strong>{" "}
      {rule
        ? t("benchmark.results.scoring.current", {
            mode,
            modeVersion: scoring.score_mode_version ?? "–",
            cap: seconds(scoring.reference_sample_cap_seconds ?? 0),
            ruleVersion: rule.version,
            comparable: seconds(rule.comparable_min_seconds),
            contributive: seconds(rule.contributive_min_seconds),
            clipped: percent(language, rule.max_clipped_ratio),
          })
        : t("benchmark.results.scoring.legacy", { mode })}
    </p>
  );
}

/** The best model of one stage, from its latest finished benchmark, against the model in production. */
function StageSummary({
  stage,
  runs,
  catalogue,
  stageModels,
}: {
  stage: Run["stage"];
  runs: Run[];
  catalogue: Model[];
  stageModels: Model[];
}) {
  const { t, language } = useI18n();
  const primary = primaryOf(stage);
  const finished = runs.find(
    (r) =>
      r.stage === stage &&
      r.status === "completed" &&
      r.results.some((x) => x.state === "complete"),
  );
  // A partial result is never crowned: its figures do not cover the same clips.
  const comparable = (finished?.results ?? [])
    .filter((x) => x.state === "complete" && primary.value(x) != null)
    .sort((a, b) => (primary.value(a) ?? 1) - (primary.value(b) ?? 1));
  const best = comparable[0];
  const second = comparable[1];
  const production = stageModels.find((m) => m.active);
  return (
    <ItemRow
      name={t(`benchmark.run.stageNames.${stage}` as MessageKey)}
      meta={
        best && finished ? (
          <>
            <p className="text-ink">{resultLabel(finished, catalogue, best)}</p>
            {second && (
              <p>
                {t("benchmark.results.ahead", {
                  gap: (
                    ((primary.value(second) ?? 0) -
                      (primary.value(best) ?? 0)) *
                    100
                  ).toFixed(1),
                  other: resultLabel(finished, catalogue, second),
                })}
              </p>
            )}
            <p>
              {dateTime(language, finished.created_at)} ·{" "}
              {finished.dataset_name}
            </p>
          </>
        ) : (
          <p>{t("benchmark.results.noBenchmark")}</p>
        )
      }
      status={
        best && (
          <div className="flex flex-col items-start gap-1 md:items-end">
            <span className="font-medium tabular-nums">
              {primary.label} {percent(language, primary.value(best))}
              <InfoTip metric={primary.metric} />
            </span>
            {production &&
              (production.id === best.model_id ? (
                <StatusPill tone="ok">
                  {t("benchmark.results.inProduction")}
                </StatusPill>
              ) : (
                <StatusPill tone="warn">
                  {t("benchmark.results.differs", { model: production.label })}
                </StatusPill>
              ))}
          </div>
        )
      }
      action={
        <Link
          className={buttonClass()}
          to={
            finished
              ? `/admin/benchmark/results?run=${finished.id}`
              : "/admin/benchmark"
          }
        >
          {t(finished ? "benchmark.results.detail" : "benchmark.results.run")}
          <span className="sr-only">
            {" "}
            · {t(`benchmark.run.stageNames.${stage}` as MessageKey)}
          </span>
        </Link>
      }
    />
  );
}
