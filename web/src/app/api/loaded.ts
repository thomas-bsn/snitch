import { useCallback, useEffect, useRef, useState } from "react";
import { errorCode } from "./client";
import { isUnreachable, onReconnected } from "./connection";

/** A call that can fail with the stable code the server gave. */
export type Result<T> = { ok: true; value: T } | { ok: false; code: string };

/** The failed result of an answer the server refused, with its stable code. */
export const failure = (error: unknown): { ok: false; code: string } => ({
  ok: false,
  code: errorCode(error) ?? "unknown",
});

/** Runs a call, turning a network failure into the "unavailable" result. */
export async function guard<T>(
  call: () => Promise<Result<T>>,
): Promise<Result<T>> {
  try {
    return await call();
  } catch {
    return { ok: false, code: "unavailable" };
  }
}

/**
 * Loads something from the server, with a way to load it again. With `keep`, a reload that fails
 * keeps what was read before and says why it is out of date (`stale`); a lost connection always
 * does, and what it made fail is loaded again when the server answers.
 */
export function useLoaded<T>(load: () => Promise<Result<T>>, keep = false) {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "failed"; code: string }
    | { status: "ready"; value: T; stale?: string }
  >({ status: "loading" });
  const [version, setVersion] = useState(0);
  // The load the value comes from: another one that fails keeps nothing.
  const source = useRef<typeof load>(undefined);
  useEffect(() => {
    let current = true;
    let failed = false;
    void guard(load).then((result) => {
      if (!current) return;
      failed = !result.ok;
      const kept = (keep || isUnreachable()) && source.current === load;
      if (result.ok) source.current = load;
      setState((before) =>
        result.ok
          ? { status: "ready", value: result.value }
          : kept && before.status === "ready"
            ? { ...before, stale: result.code }
            : { status: "failed", code: result.code },
      );
    });
    const stop = onReconnected(() => {
      if (failed) setVersion((n) => n + 1);
    });
    return () => {
      current = false;
      stop();
    };
  }, [load, version, keep]);
  const reload = useCallback(() => setVersion((n) => n + 1), []);
  return {
    state,
    reload,
    set: (value: T) => setState({ status: "ready", value }),
  };
}
