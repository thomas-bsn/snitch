import { History, Search, X } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useLocation, useNavigate } from "react-router";
import { ErrorAlert } from "../components/Alert";
import { buttonClass } from "../components/buttons";
import { useI18n } from "../i18n";
import { useSession } from "../session";
import { usePhone } from "./usePhone";
import { searchHistoryApi, type SearchHistoryItem } from "./searchHistoryApi";

/**
 * The search field of the header: submitting opens the search screen. Focusing it shows the
 * last searches of the account (ADR 0069), to run again or to remove. On a phone, where search is a
 * screen of its own, they are its content as long as nothing is searched.
 */
export function HeaderSearch() {
  const { t } = useI18n();
  const { session } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SearchHistoryItem[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef(0);
  const visible = open && items.length > 0;
  const phone = usePhone();
  const pinned =
    phone &&
    location.pathname === "/search" &&
    !new URLSearchParams(location.search).get("q");

  // Synchronize before paint: a delayed effect could erase typing after navigation.
  useLayoutEffect(() => {
    if (location.pathname === "/search") {
      setQuery(new URLSearchParams(location.search).get("q") ?? "");
    }
  }, [location.pathname, location.search]);

  /**
   * Runs the history calls one after the other, so a late answer never brings back a removed
   * search. Answers null on a failure, undefined when a newer call or a closing made it stale.
   */
  async function ask(call: () => Promise<SearchHistoryItem[] | null>) {
    const turn = ++latest.current;
    const answer = queue.current.then(call).catch(() => null);
    queue.current = answer;
    const next = await answer;
    return turn === latest.current ? next : undefined;
  }

  function close() {
    latest.current++;
    setOpen(false);
    // Forgotten at once: another account may be signed in when the list opens again.
    setItems([]);
    setConfirming(false);
    setFailed(false);
  }

  async function show() {
    close();
    setOpen(true);
    const next = await ask(searchHistoryApi.list);
    if (next) setItems(next);
  }

  async function remove(id: number, row: HTMLElement | null) {
    setFailed(false);
    const next = await ask(() =>
      searchHistoryApi.remove(id, session?.csrf_token),
    );
    if (next === undefined) return;
    if (next === null) return setFailed(true);
    if (row?.contains(document.activeElement)) {
      // The focused button leaves with its row: go to the neighbour's, else back to the field.
      const sibling = row.nextElementSibling ?? row.previousElementSibling;
      const target = sibling?.querySelector<HTMLElement>("[data-remove]");
      (target ?? input.current)?.focus();
    }
    setItems(next);
  }

  async function clear() {
    setFailed(false);
    const next = await ask(() => searchHistoryApi.clear(session?.csrf_token));
    if (next === undefined) return;
    if (next === null) return setFailed(true);
    input.current?.focus();
    setItems(next);
  }

  useEffect(() => {
    if (pinned) void show();
    else close();
    // Opened once, on arrival, and folded on leaving or widening: both are new at every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Read the field itself: a submit that follows a scripted fill can arrive before React has
    // committed the last change to state, and the user's query must not be dropped.
    search(String(new FormData(event.currentTarget).get("q") ?? ""));
  }

  function search(text: string) {
    const trimmed = text.trim();
    if (pinned && !trimmed) return;
    close();
    // The search screen searches the first 200 characters: the history keeps the same ones.
    if (trimmed)
      void ask(() =>
        searchHistoryApi.record(trimmed.slice(0, 200), session?.csrf_token),
      );
    const current = new URLSearchParams(location.search);
    const params = new URLSearchParams();
    for (const key of [
      "from",
      "to",
      "source",
      "visibility",
      "owner",
      "person",
      "state",
      // The Library filter rides along so it is still there on return.
      "filter",
    ]) {
      const value = current.get(key);
      if (value) params.set(key, value);
    }
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    params.delete("page");
    navigate(
      `/search${params.size ? `?${params.toString().replace(/\+/g, "%20")}` : ""}`,
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && visible && !pinned) {
      // The browser would also empty a search field.
      event.preventDefault();
      input.current?.focus();
      close();
    } else if (event.key === "ArrowDown" && !visible) {
      event.preventDefault();
      void show();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!visible) return;
      event.preventDefault();
      // The field, each search, then the footer; a removal button counts as its row.
      const stops = [
        input.current!,
        ...popup.current!.querySelectorAll<HTMLElement>("[data-stop]"),
      ];
      const here = stops.findIndex((stop) =>
        stop.parentElement!.contains(document.activeElement),
      );
      stops[here + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
    }
  }

  return (
    <div
      ref={root}
      className="min-w-0 max-w-[460px] flex-1 md:relative"
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!pinned && !event.currentTarget.contains(event.relatedTarget))
          close();
      }}
    >
      <form
        role="search"
        onSubmit={submit}
        className="flex h-11 items-center gap-2 rounded-lg border border-line-strong px-3 text-mute focus-within:border-accent md:h-9"
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <input
          ref={input}
          type="search"
          name="q"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={(event) => {
            if (!root.current?.contains(event.relatedTarget) && !visible)
              void show();
          }}
          onClick={() => {
            if (!open) void show();
          }}
          aria-label={t("header.searchLabel")}
          placeholder={t("header.searchPlaceholder")}
          className="h-full min-h-11 min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-mute"
        />
      </form>
      {/* Only while open: a modal leaves any live region, and the header around it, exposed. */}
      {open && (
        <span aria-live="polite" className="sr-only">
          {visible && t("header.history.available", { count: items.length })}
        </span>
      )}
      {visible && (
        <div
          ref={popup}
          role="group"
          aria-label={t("header.history.title")}
          // Keeps the focus in the field: Safari gives none to a clicked button, and the
          // list would close before the click.
          onMouseDown={(event) => event.preventDefault()}
          className={
            pinned
              ? "pt-1.5 text-base"
              : "absolute inset-x-4 top-full z-40 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-xl border border-line bg-surface p-1.5 text-ink shadow-pop md:inset-x-0 md:mt-1"
          }
        >
          {failed && <ErrorAlert>{t("header.history.failed")}</ErrorAlert>}
          <ul>
            {items.map((item) => (
              <li key={item.id} className="flex">
                <button
                  type="button"
                  data-stop
                  onClick={() => {
                    input.current?.focus();
                    setQuery(item.query);
                    search(item.query);
                  }}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 text-left text-sm hover:bg-side max-md:text-base"
                >
                  <History
                    className="size-4 shrink-0 text-mute"
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.query}</span>
                </button>
                <button
                  type="button"
                  data-remove
                  aria-label={t("header.history.remove", {
                    query: item.query,
                  })}
                  onClick={(event) =>
                    void remove(item.id, event.currentTarget.closest("li"))
                  }
                  className="flex size-11 shrink-0 items-center justify-center rounded-md text-mute hover:bg-side hover:text-ink"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-1.5">
            {confirming ? (
              <>
                <p id="clear-searches" className="mr-auto px-2.5 text-sm">
                  {t("header.history.confirm")}
                </p>
                <button
                  type="button"
                  data-stop
                  autoFocus
                  aria-describedby="clear-searches"
                  onClick={() => {
                    input.current?.focus();
                    setConfirming(false);
                  }}
                  className={`${buttonClass("secondary")} min-h-11`}
                >
                  {t("header.history.cancel")}
                </button>
                <button
                  type="button"
                  onClick={() => void clear()}
                  className={`${buttonClass("danger")} min-h-11`}
                >
                  {t("header.history.confirmClear")}
                </button>
              </>
            ) : (
              <button
                type="button"
                data-stop
                onClick={() => setConfirming(true)}
                className="min-h-11 rounded-md px-2.5 text-sm font-medium text-mute hover:bg-side hover:text-ink"
              >
                {t("header.history.clear")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
