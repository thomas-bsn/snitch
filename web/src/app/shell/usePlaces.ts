import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router";
import { hasLastSeen } from "../library/clipNeighbours";
import { TAB_ROOTS, parentOf, stepOf, tabOf, type Tab } from "./places";
import { usePhone } from "./usePhone";

type Place = { address: string; state: unknown; step: string };

/** The moment of a clip moves with the playback: it is not another place to scroll in. */
const scrollKey = (address: string) =>
  address.replace(/([?&])t=\d+&?/, "$1").replace(/[?&]$/, "");

/** The position of the current entry in the browser history, as React Router numbers it. */
const historyIndex = () =>
  (window.history.state as { idx?: number } | null)?.idx ?? 0;

/** Whether an element can no longer hold the focus: removed or hidden, or nothing had it. */
const isGone = (element: Element | null) =>
  !element ||
  element === document.body ||
  element.getClientRects().length === 0;

/**
 * The place of each phone tab: its stack of screens and their scroll position, so that a tab, a
 * folder or a list is found again where it was left. Kept in memory only: a reload starts from the
 * address shown, and signing out forgets everything.
 */
export function usePlaces() {
  const phone = usePhone();
  const location = useLocation();
  const kind = useNavigationType();
  const navigate = useNavigate();
  const { pathname, search, state } = location;
  const [tab, setTab] = useState<Tab>("clips");
  const stacks = useRef<Partial<Record<Tab, Place[]>>>({});
  // The browser history as far as this page knows it: where a real "back" would lead.
  const entries = useRef<{ address: string; tab: Tab }[]>([]);
  const current = useRef<{ place: Place; tab: Tab; page: string | null }>(null);
  // Set just before a navigation that returns to a place.
  const returning = useRef<Tab>(null);
  const scrolls = useRef(new Map<string, number>());
  const stopRestoring = useRef<() => void>(null);
  const leaving = useRef<MutationObserver>(null);

  const parent = parentOf(pathname, search, state);

  useLayoutEffect(() => {
    const place: Place = {
      address: pathname + search,
      state,
      step: stepOf(pathname, search),
    };
    const before = current.current;
    const index = historyIndex();
    const known = kind === "POP" ? entries.current[index]?.tab : undefined;
    const next =
      tabOf(pathname) ??
      known ??
      returning.current ??
      before?.tab ??
      tabOf(parent ?? "") ??
      "clips";

    const stack = stacks.current[next] ?? [];
    const at = stack.map((p) => p.step).lastIndexOf(place.step);
    stacks.current[next] =
      parent === null
        ? [place]
        : at >= 0
          ? [...stack.slice(0, at), place]
          : before && before.tab !== next
            ? [place]
            : [...(kind === "REPLACE" ? stack.slice(0, -1) : stack), place];
    if (kind === "PUSH") entries.current.length = index;
    entries.current[index] = { address: place.address, tab: next };

    const back = kind === "POP" || returning.current !== null;
    const page = new URLSearchParams(search).get("page");
    const moved =
      before &&
      (before.place.step !== place.step ||
        before.tab !== next ||
        before.page !== page);
    returning.current = null;
    current.current = { place, tab: next, page };
    setTab(next);

    if (!phone || !moved) return;
    stopRestoring.current?.();
    // Once the screen that held the focus is gone, often after its successor has loaded, the next
    // one is read from its start.
    leaving.current?.disconnect();
    const held = document.activeElement;
    const main = document.getElementById("main");
    const hand = () => {
      if (!isGone(held)) return;
      leaving.current?.disconnect();
      if (isGone(document.activeElement)) main?.focus({ preventScroll: true });
    };
    leaving.current = new MutationObserver(hand);
    if (main) leaving.current.observe(main, { childList: true, subtree: true });
    hand();
    // The Library goes back by itself to the last clip browsed.
    if (back && pathname === "/library" && hasLastSeen(place.address)) return;
    const top = back ? (scrolls.current.get(scrollKey(place.address)) ?? 0) : 0;
    window.scrollTo(0, top);
    if (top === 0) return;
    // The content comes later: follow its height for a moment, unless the person scrolls.
    const observer = new ResizeObserver(() => window.scrollTo(0, top));
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      for (const event of ["pointerdown", "wheel", "keydown"])
        window.removeEventListener(event, stop);
      stopRestoring.current = null;
    };
    const timer = setTimeout(stop, 3000);
    for (const event of ["pointerdown", "wheel", "keydown"])
      window.addEventListener(event, stop, { passive: true });
    stopRestoring.current = stop;
    observer.observe(document.body);
  }, [location, kind, parent, phone]);

  useEffect(() => {
    if (!phone) return;
    const remember = () => {
      if (!stopRestoring.current && current.current)
        scrolls.current.set(
          scrollKey(current.current.place.address),
          window.scrollY,
        );
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      window.removeEventListener("scroll", remember);
      stopRestoring.current?.();
      leaving.current?.disconnect();
    };
  }, [phone]);

  /** Another tab comes back where it was left; the current one goes to its root. */
  const openTab = useCallback(
    (target: Tab) => {
      const place = stacks.current[target]?.at(-1);
      const here = current.current;
      if (target === here?.tab && here.place.address === TAB_ROOTS[target]) {
        stopRestoring.current?.();
        window.scrollTo(0, 0);
        return;
      }
      if (target === here?.tab || !place) {
        void navigate(TAB_ROOTS[target]);
        return;
      }
      returning.current = target;
      void navigate(place.address, { state: place.state });
    },
    [navigate],
  );

  /** The previous screen of this tab, else the one above. */
  const goBack = useCallback(() => {
    if (parent === null) return;
    const target = stacks.current[tab]?.at(-2) ?? {
      address: parent,
      state: undefined,
    };
    returning.current = tab;
    // Already in the browser history, without another tab in between: really go back, so that the
    // button of the browser says the same thing.
    const index = historyIndex();
    for (let i = index - 1; entries.current[i]?.tab === tab; i--) {
      if (entries.current[i].address === target.address) {
        void navigate(i - index);
        return;
      }
    }
    void navigate(target.address, { state: target.state, replace: true });
  }, [navigate, parent, tab]);

  return { tab, inner: parent !== null, openTab, goBack };
}
