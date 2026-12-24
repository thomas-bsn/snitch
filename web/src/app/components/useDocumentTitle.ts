import { useLayoutEffect, useSyncExternalStore } from "react";

let heading = "";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Sets the tab title to "<screen> · Snitch" while the screen is shown. The header of a phone
 * shows the same name, or `short` when given.
 */
export function useDocumentTitle(screen?: string, short = screen) {
  useLayoutEffect(() => {
    document.title = screen ? `${screen} · Snitch` : "Snitch";
    heading = short ?? "";
    listeners.forEach((listener) => listener());
  }, [screen, short]);
}

/** The name of the current screen, for the header of a phone. */
export const useScreenHeading = () =>
  useSyncExternalStore(subscribe, () => heading);
