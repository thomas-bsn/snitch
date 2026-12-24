import { useSyncExternalStore } from "react";
import { isPhone, subscribePhone } from "../shell/usePhone";

// One volume for every player of the application, kept in this browser.
const KEY = "snitch.volume";
const listeners = new Set<() => void>();

function read(): number {
  try {
    const stored = Number(localStorage.getItem(KEY));
    if (localStorage.getItem(KEY) !== null && stored >= 0 && stored <= 1)
      return stored;
  } catch {
    // Storage can be blocked: the volume then lasts for the page only.
  }
  return 1;
}

let level = read();

/** Full on a phone, which has its own buttons: without our control, a stored level could not be raised. */
export const getVolume = () => (isPhone() ? 1 : level);

export function setVolume(value: number) {
  const next = Math.min(1, Math.max(0, value));
  if (next === level || isPhone()) return;
  level = next;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    // Not persisted.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeVolume(listener: () => void) {
  listeners.add(listener);
  const stop = subscribePhone(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
}

export const useVolume = () =>
  useSyncExternalStore(subscribeVolume, getVolume, getVolume);
