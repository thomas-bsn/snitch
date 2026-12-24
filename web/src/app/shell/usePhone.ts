import { useSyncExternalStore } from "react";

/** The same limit as the `max-md:` variant of styles.css. */
const PHONE_QUERY =
  "(max-width: 767.98px), (max-height: 479.98px) and (pointer: coarse)";

function subscribe(listener: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Whether the phone layout applies, for what CSS alone cannot decide. */
export function usePhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
  );
}
