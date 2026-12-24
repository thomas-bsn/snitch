import { Pause, Play, Settings2 } from "lucide-react";
import { useState } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import type { Queue } from "./model";

/** Pause and number of simultaneous tasks, applied at once and shown as the server holds them. */
export function QueueControls({
  summary,
  onChanged,
}: {
  summary: Pick<Queue["summary"], "paused" | "max_concurrency">;
  onChanged: () => Promise<void>;
}) {
  const { t, error } = useI18n();
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  async function save(paused: boolean, max: number) {
    setBusy(true);
    setFailure(undefined);
    try {
      const result = await api.PUT("/api/admin/job-controls", {
        params: { header: mutation(session?.csrf_token) },
        body: { paused, max_concurrency: max },
      });
      if (result.error) setFailure(errorCode(result.error) ?? "unknown");
      else await onChanged();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  const { paused, max_concurrency: max } = summary;
  const Icon = paused ? Play : Pause;
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => void save(!paused, max)}
        className={buttonClass()}
      >
        <Icon aria-hidden="true" className="size-4" />
        {t(paused ? "queue.controls.resume" : "queue.controls.pause")}
      </button>
      <label className="flex items-center gap-2 text-sm text-mute">
        <Settings2 aria-hidden="true" className="size-4 shrink-0" />
        <span className="sr-only sm:not-sr-only">
          {t("queue.controls.concurrency")}
        </span>
        <select
          disabled={busy}
          value={max}
          onChange={(e) => void save(paused, Number(e.target.value))}
          className="h-11 min-w-14 rounded-lg border border-line-strong bg-surface px-2 text-ink md:h-9"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {failure && (
        <div className="order-last w-full">
          <ErrorAlert>{error(failure)}</ErrorAlert>
        </div>
      )}
    </>
  );
}
