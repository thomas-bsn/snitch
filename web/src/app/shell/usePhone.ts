import { useSyncExternalStore } from "react";

/** The same limit as the `max-md:` variant of styles.css. */
const PHONE_QUERY =
  "(max-width: 767.98px), (max-height: 479.98px) and (pointer: coarse)";

export function subscribePhone(listener: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export const isPhone = () => window.matchMedia(PHONE_QUERY).matches;

/** Whether the phone layout applies, for what CSS alone cannot decide. */
export const usePhone = () => useSyncExternalStore(subscribePhone, isPhone);
