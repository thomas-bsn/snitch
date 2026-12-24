import { Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { buttonClass } from "../../components/buttons";
import { useDocumentTitle } from "../../components/useDocumentTitle";
import { useI18n } from "../../i18n";
import { RootIndexingPanel } from "../../library/RootIndexingPanel";
import { Loaded } from "../AdminPage";
import { ClipPanel } from "./ClipPanel";
import { ThumbnailSetting } from "./ClipThumbnail";
import { HistoryList } from "./HistoryList";
import { finishedKey, rowsIn, TAB_OF, TABS, type Row, type Tab } from "./model";
import { PlanForm } from "./PlanForm";
import { QueueControls } from "./QueueControls";
import { QueueRow, useClipName } from "./QueueRow";
import { useQueue, type Move } from "./useQueue";

/** Rows a section draws at first, and how many more each request adds; its count is never limited. */
const ROWS_AT_FIRST = 50;
const ROWS_PER_REQUEST = 100;

const PAGES = [...TABS, "history"] as const;
type Page = (typeof PAGES)[number];

const addressOf = (page: Page) =>
  page === "running" ? "/queue" : `/queue?tab=${page}`;

/** The current time, for the relative dates: they move by the minute. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The clips of one section, those that just left it kept a moment with the place they went to. */
function Section({
  tab,
  rows,
  moves,
  now,
  onOpen,
}: {
  tab: Tab;
  rows: Row[];
  moves: Move[];
  now: number;
  onOpen: (row: Row) => void;
}) {
  const { t } = useI18n();
  const [limit, setLimit] = useState(ROWS_AT_FIRST);
  const here = rowsIn(rows, tab);
  const list: { row: Row; moved?: { to?: Page } }[] = here
    .slice(0, limit)
    .map((row) => ({ row }));
  const byClip = new Map(rows.map((row) => [row.clipId, row]));
  moves
    .filter((move) => move.from === tab && move.at < limit)
    .sort((a, b) => a.at - b.at)
    .forEach((move) => {
      const row = byClip.get(move.clipId);
      const to = row && TAB_OF[row.state];
      if (to === tab) return;
      list.splice(move.at, 0, {
        row: row ?? move.row,
        // A finished analysis the queue no longer lists is in the history.
        moved: { to: to ?? (move.row.run ? "history" : undefined) },
      });
    });
  const arriving = new Set(
    moves.filter((move) => move.from !== tab).map((move) => move.clipId),
  );
  const left = here.length - limit;
  return (
    <>
      {list.length === 0 ? (
        <p className="m-0 py-6 text-mute">{t(`queue.empty.${tab}`)}</p>
      ) : (
        <ul data-queue-list={tab} className="m-0 list-none p-0">
          {list.map(({ row, moved }) => (
            <QueueRow
              key={row.clipId}
              row={row}
              now={now}
              fresh={arriving.has(row.clipId)}
              moved={moved}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3 text-sm text-mute">
        {left > 0 && (
          <div data-more className="flex flex-wrap items-center gap-3">
            <span>{t("queue.shown", { n: limit, total: here.length })}</span>
            <button
              type="button"
              onClick={() => setLimit(limit + ROWS_PER_REQUEST)}
              className={buttonClass()}
            >
              {t("queue.showMore", { n: Math.min(left, ROWS_PER_REQUEST) })}
            </button>
          </div>
        )}
        {tab === "done" && (
          <p className="m-0">
            {t("queue.doneHint")}{" "}
            <Link
              to={addressOf("history")}
              className="inline-flex min-h-11 items-center font-medium text-accent-ink underline md:min-h-0"
            >
              {t("queue.allHistory")}
            </Link>
          </p>
        )}
        {list.length > 0 && (
          <div className="ml-auto">
            <ThumbnailSetting />
          </div>
        )}
      </div>
    </>
  );
}

/** The Task queue, an entry of the sidebar of its own (administrators only; the route guards it). */
export function QueuePage() {
  const { t } = useI18n();
  useDocumentTitle(t("nav.queue"));
  const { view, stream, refresh, failure, controls } = useQueue();
  const clipName = useClipName();
  const now = useNow();
  const [params] = useSearchParams();
  const page = PAGES.find((p) => p === params.get("tab")) ?? "running";
  const [plan, setPlan] = useState<{ clipId?: number }>();
  const [selected, setSelected] = useState<Row>();
  const currentTab = useRef<HTMLAnchorElement>(null);

  // On a phone the section bar scrolls: the current one stays in view.
  const ready = !!view;
  useEffect(() => {
    currentTab.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [page, ready]);

  // The panel stays on its clip, wherever it goes, and keeps the last state of one that left.
  const live = view?.rows.find((row) => row.clipId === selected?.clipId);
  useEffect(() => {
    if (live) setSelected((open) => open && live);
  }, [live]);

  const open = useCallback((row: Row) => setSelected(row), []);
  const changed = useCallback(() => void refresh(), [refresh]);
  function close() {
    setSelected(undefined);
    // The row that opened the panel may be gone with its clip: the focus then goes to the section.
    setTimeout(() => {
      if (document.activeElement === document.body) currentTab.current?.focus();
    }, 50);
  }

  const arrived = view?.arrived ?? [];
  const summary = view?.queue.summary;
  return (
    <section className="flex flex-col gap-4 px-4 py-6 max-md:py-4 md:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 text-[22px] font-semibold max-md:sr-only">
            {t("queue.title")}
          </h1>
          <div
            data-queue-summary
            className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-mute"
          >
            <p role="status" className="m-0">
              {t(
                stream === "live"
                  ? "queue.live.on"
                  : stream === "forbidden"
                    ? "queue.live.forbidden"
                    : "queue.live.off",
              )}
            </p>
            {summary && (
              <p className="m-0">
                <span aria-hidden="true" className="hidden sm:inline">
                  ·{" "}
                </span>
                {t("queue.controls.running", {
                  n: summary.running_tasks,
                  max: summary.max_concurrency,
                })}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {controls && <QueueControls summary={controls} onChanged={refresh} />}
          <button
            type="button"
            aria-expanded={!!plan}
            onClick={() => setPlan(plan ? undefined : {})}
            className={buttonClass("primary")}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("queue.plan.open")}
          </button>
        </div>
      </div>
      {controls?.paused && (
        <p
          data-paused
          className="m-0 rounded-lg bg-warn-bg px-3 py-2.5 text-warn-fg"
        >
          {t("queue.controls.paused")}
        </p>
      )}
      {plan && (
        <PlanForm
          key={plan.clipId ?? 0}
          clipId={plan.clipId}
          onStarted={changed}
        />
      )}
      <RootIndexingPanel statusOnly />
      <nav
        aria-label={t("queue.tabs.label")}
        tabIndex={0}
        className="relative -mx-4 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0"
      >
        <ul className="m-0 flex list-none gap-1 p-0">
          {PAGES.map((name) => {
            const count =
              view && name !== "history"
                ? rowsIn(view.rows, name).length
                : undefined;
            return (
              <li
                key={name}
                className={name === "history" ? "ml-auto" : undefined}
              >
                <Link
                  ref={name === page ? currentTab : undefined}
                  to={addressOf(name)}
                  aria-current={name === page ? "page" : undefined}
                  className={`-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 font-medium whitespace-nowrap md:h-10 ${
                    name === page
                      ? "border-accent text-ink"
                      : "border-transparent text-mute hover:text-ink"
                  }`}
                >
                  {t(`queue.tabs.${name}`)}
                  {count !== undefined && (
                    <span
                      data-count={name}
                      className={`rounded-full px-1.5 text-xs tabular-nums ${
                        name === "errors" && count > 0
                          ? "bg-bad-bg text-bad-fg"
                          : "bg-side text-ink"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p role="status" data-announce className="sr-only">
        {arrived.length > 3
          ? t("queue.moved.many", { n: arrived.length })
          : arrived
              .map(({ row, to }) => {
                const tab = to ?? (row.run ? "history" : undefined);
                return t("admin.fact", {
                  label: clipName(row),
                  value: tab
                    ? t("queue.moved.to", { tab: t(`queue.tabs.${tab}`) })
                    : t("queue.moved.gone"),
                });
              })
              .join(". ")}
      </p>
      {page === "history" ? (
        <HistoryList finished={view && finishedKey(view.queue)} />
      ) : (
        <Loaded
          state={
            view
              ? { status: "ready", value: view }
              : failure
                ? { status: "failed", code: failure }
                : { status: "loading" }
          }
          onRetry={changed}
        >
          {({ rows, moves }) => (
            <Section
              key={page}
              tab={page}
              rows={rows}
              moves={moves}
              now={now}
              onOpen={open}
            />
          )}
        </Loaded>
      )}
      {selected && (
        <ClipPanel
          key={selected.clipId}
          row={live ?? selected}
          gone={!live}
          now={now}
          onClose={close}
          onChanged={changed}
          onPlan={(clipId) => {
            setSelected(undefined);
            // Once the panel has given the focus back, so that the form keeps the one it takes.
            setTimeout(() => setPlan({ clipId }), 50);
          }}
        />
      )}
    </section>
  );
}
