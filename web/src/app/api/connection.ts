import { useSyncExternalStore } from "react";

// Tracks whether the server answers. Any request that gets no usable answer marks it
// unreachable; the interface then says so and tries again, and only a retry that read the
// session clears the mark.

let unreachable = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function markUnreachable() {
  if (unreachable) return;
  unreachable = true;
  emit();
}

export function markReachable() {
  if (!unreachable) return;
  unreachable = false;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const isUnreachable = () => unreachable;

/** Calls back each time the server answers again; answers how to stop. */
export const onReconnected = (callback: () => void) =>
  subscribe(() => {
    if (!unreachable) callback();
  });

export function useServerUnreachable(): boolean {
  return useSyncExternalStore(subscribe, isUnreachable, () => false);
}
