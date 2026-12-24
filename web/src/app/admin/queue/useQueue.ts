import { useCallback, useEffect, useRef, useState } from "react";
import type { components } from "../../../api.gen";
import { failure as refused, guard } from "../../api/loaded";
import { useEventStream } from "../../api/useEventStream";
import {
  rowsIn,
  rowsOf,
  TAB_OF,
  TABS,
  type Queue,
  type Row,
  type Tab,
} from "./model";

type QueueDelta = components["schemas"]["AnalysisQueueDelta"];
type Controls = Pick<Queue["summary"], "paused" | "max_concurrency">;

/** Reads without the shared client, which would raise the global unreachable screen. */
const read = <T>(path: string) =>
  guard<T>(async () => {
    const response = await fetch(path);
    const body: unknown = await response.json();
    return response.ok ? { ok: true, value: body as T } : refused(body);
  });

/** How long a clip that changed section stays where it was, saying where it went. */
const LINGER_MS = 8000;

/** A clip that just entered the queue (no `from`) or left a section, at the place it had there. */
export type Move = {
  clipId: number;
  from?: Tab;
  at: number;
  row: Row;
  until: number;
};

type View = {
  queue: Queue;
  rows: Row[];
  moves: Move[];
  /** The last clips that reached a section worth announcing, or left the queue. */
  arrived: { row: Row; to?: Tab }[];
};

function movesBetween(before: Row[], after: Row[]): Move[] {
  const until = Date.now() + LINGER_MS;
  const now = new Map(after.map((row) => [row.clipId, row]));
  const known = new Set(before.map((row) => row.clipId));
  const left = TABS.flatMap((from) =>
    rowsIn(before, from).flatMap((row, at) => {
      const next = now.get(row.clipId);
      return next && TAB_OF[next.state] === from
        ? []
        : [{ clipId: row.clipId, from, at, row, until }];
    }),
  );
  const entered = after
    .filter((row) => !known.has(row.clipId))
    .map((row) => ({ clipId: row.clipId, at: 0, row, until }));
  return [...left, ...entered];
}

/** The live queue as rows, with the transitions that are still worth showing. */
export function useQueue() {
  const [view, setView] = useState<View>();
  const [failure, setFailure] = useState<string>();
  const [controls, setControls] = useState<Controls>();
  // The stream sends what changed after the first snapshot: the view it applies it to is kept here.
  const held = useRef<View | undefined>(undefined);
  const show = useCallback((next: View) => {
    held.current = next;
    setView(next);
  }, []);
  const apply = useCallback(
    (queue: Queue) => {
      const before = held.current;
      const rows = rowsOf(queue);
      const moves = before ? movesBetween(before.rows, rows) : [];
      const now = new Map(rows.map((row) => [row.clipId, row]));
      const arrived = moves.flatMap((move) => {
        if (!move.from) return [];
        const row = now.get(move.clipId);
        const to = row && TAB_OF[row.state];
        // The server lists the last few finished clips only: one pushed out by another did not move.
        if (!to && move.from === "done") return [];
        return to === "running" || to === "waiting"
          ? []
          : [{ row: row ?? move.row, to }];
      });
      show({
        queue,
        rows,
        // A newer move of the same clip out of the same section replaces the older one.
        moves: [
          ...(before?.moves ?? []).filter(
            (old) =>
              old.until > Date.now() &&
              !moves.some(
                (move) => move.clipId === old.clipId && move.from === old.from,
              ),
          ),
          ...moves,
        ],
        arrived: arrived.length > 0 ? arrived : (before?.arrived ?? []),
      });
    },
    [show],
  );

  const moves = view?.moves;
  useEffect(() => {
    if (!moves?.length) return;
    const next = Math.min(...moves.map((move) => move.until));
    const timer = setTimeout(
      () => {
        const current = held.current!;
        show({
          ...current,
          moves: current.moves.filter((move) => move.until > Date.now()),
        });
      },
      Math.max(0, next - Date.now()) + 50,
    );
    return () => clearTimeout(timer);
  }, [moves, show]);

  // The server pushes the whole queue once, then only the runs that changed; polling only covers a stream that is down.
  // A failed refresh keeps the last known view: the page says it is reconnecting and the next
  // snapshot or poll replaces the view. The pause and the concurrency are then read on their own.
  const refresh = useCallback(async () => {
    const queue = await read<Queue>("/api/admin/analysis/queue");
    if (queue.ok) return apply(queue.value);
    setFailure(queue.code);
    const result = await read<Controls>("/api/admin/job-controls");
    if (!result.ok) return;
    const { paused, max_concurrency } = result.value;
    setControls({ paused, max_concurrency });
    const last = held.current;
    if (last)
      show({
        ...last,
        queue: {
          ...last.queue,
          summary: { ...last.queue.summary, paused, max_concurrency },
        },
      });
  }, [apply, show]);
  const applyDelta = useCallback(
    (delta: QueueDelta) => {
      const before = held.current?.queue;
      if (!before) return false;
      const known = new Map(before.active.map((run) => [run.id, run]));
      const changed = new Map(delta.active.map((run) => [run.id, run]));
      const active: Queue["active"] = [];
      for (const id of delta.active_ids) {
        const run = changed.get(id) ?? known.get(id);
        if (!run) return false;
        active.push(run);
      }
      apply({
        active,
        awaiting_review: delta.awaiting_review,
        completed: delta.completed,
        tasks: delta.tasks,
        summary: delta.summary,
      });
      return true;
    },
    [apply],
  );
  const stream = useEventStream<Queue, QueueDelta>(
    "/api/admin/analysis/queue/events",
    apply,
    refresh,
    undefined,
    applyDelta,
  );
  return {
    view,
    stream,
    refresh,
    /** Why there is no view yet. */
    failure: stream === "forbidden" ? "forbidden" : failure,
    /** Known even when the queue could not be read. */
    controls: view?.queue.summary ?? controls,
  };
}
