import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Link } from "react-router";
import type { components } from "../../../api.gen";
import { api } from "../../api/client";
import { failure, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { Disclosure } from "../../components/Disclosure";
import { useI18n } from "../../i18n";
import type { MessageKey } from "../../i18n/messages";
import { useFormatDate } from "../format";
import { IdentificationBadge } from "./Diagnosis";
import { useClipName } from "./QueueRow";
import { StepTimeline } from "./StepTimeline";

type History = components["schemas"]["AnalysisRunHistory"];

/**
 * The durable record of every finished analysis run, steps and failures included: the only
 * paginated and searchable part of the queue.
 */
export function HistoryList({
  finished,
}: {
  /** What the live queue says of the finished analyses: the page is read again when it changes. */
  finished?: string;
}) {
  const { t } = useI18n();
  const formatDate = useFormatDate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const clipName = useClipName();
  const { state, reload } = useLoaded(
    useCallback(
      () =>
        guard<History>(async () => {
          const { data, error } = await api.GET("/api/admin/analysis/history", {
            params: { query: { page, q: query || undefined } },
          });
          return data ? { ok: true, value: data } : failure(error);
        }),
      [page, query],
    ),
    true,
  );
  const seen = useRef(finished);
  useEffect(() => {
    if (seen.current === finished) return;
    seen.current = finished;
    reload();
  }, [finished, reload]);
  function submit(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }
  const history = state.status === "ready" ? state.value : undefined;
  // A list already read stays when it cannot be read again.
  const failed =
    state.status === "failed" || (state.status === "ready" && !!state.stale);
  return (
    <div data-history className="flex flex-col gap-3">
      <form
        role="search"
        aria-label={t("queue.tabs.history")}
        onSubmit={submit}
        className="flex flex-wrap items-end gap-2"
      >
        <label className="flex w-full max-w-sm flex-col gap-1 text-sm font-medium">
          {t("queue.history.search")}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink md:h-9"
          />
        </label>
        <button className={buttonClass()}>{t("queue.history.submit")}</button>
      </form>
      {state.status === "loading" && <p role="status">{t("app.loading")}</p>}
      {failed && (
        <div className="flex flex-col items-start gap-3">
          <ErrorAlert>{t("queue.history.failed")}</ErrorAlert>
          <button type="button" onClick={reload} className={buttonClass()}>
            {t("admin.retry")}
          </button>
        </div>
      )}
      {history?.items.length === 0 && (
        <p className="m-0 text-mute">{t("queue.history.empty")}</p>
      )}
      {history && history.items.length > 0 && (
        <ul className="m-0 list-none border-t border-line p-0">
          {history.items.map((run) => (
            <li
              key={run.id}
              data-history-run={run.id}
              className="border-b border-line py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-4">
                <Link
                  to={`/clips/${run.clip_id}`}
                  className="inline-flex min-h-11 min-w-11 items-center font-medium break-words hover:underline md:min-h-0"
                >
                  {clipName({ name: run.clip_name, clipId: run.clip_id })}
                </Link>
                <p className="m-0 text-sm text-mute">
                  {t(`queue.scope.${run.scope}`)} ·{" "}
                  <span
                    className={
                      run.status === "failed"
                        ? "font-medium text-bad-fg"
                        : undefined
                    }
                  >
                    {t(`queue.run.${run.status}`)}
                  </span>{" "}
                  · {formatDate(run.finished_at ?? run.updated_at)}
                </p>
              </div>
              <IdentificationBadge run={run} />
              <Disclosure
                id={`history-${run.id}`}
                label={t("queue.history.details")}
              >
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {run.steps
                    .filter((s) => s.status !== "not_applicable")
                    .map((step) => (
                      <li
                        key={step.step}
                        data-history-step={step.step}
                        className={`rounded-lg border px-2 py-1 text-xs ${step.status === "failed" ? "border-warn-fg bg-warn-bg text-warn-fg" : "border-line"}`}
                      >
                        <strong>{t(`clip.analysis.step.${step.step}`)}</strong>{" "}
                        · {t(`clip.analysis.status.${step.status}`)}
                        {step.status === "failed" &&
                          ` · ${t(`clip.analysis.reason.${step.reason}` as MessageKey)}`}
                        {step.attempt > 1 &&
                          ` · ${t("queue.attempt", { n: step.attempt })}`}
                        <StepTimeline
                          step={t(`clip.analysis.step.${step.step}`)}
                          events={step.events ?? []}
                        />
                      </li>
                    ))}
                </ul>
              </Disclosure>
            </li>
          ))}
        </ul>
      )}
      {history && history.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-mute">
          <span>
            {t("queue.page", { page })} ·{" "}
            {t("queue.history.total", { n: history.total })}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className={buttonClass()}
            >
              {t("queue.previous")}
            </button>
            <button
              type="button"
              disabled={page * history.page_size >= history.total}
              onClick={() => setPage(page + 1)}
              className={buttonClass()}
            >
              {t("queue.next")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
