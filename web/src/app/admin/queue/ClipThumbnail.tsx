import { ImageOff } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "../../api/client";
import { useI18n } from "../../i18n";
import {
  DEFAULT_THUMBNAIL_SIZE,
  THUMBNAIL_SIZES,
  storeThumbnailSize,
  storedThumbnailSize,
  type ThumbnailSize,
} from "../../preferences";
import type { MessageKey } from "../../i18n/messages";

// The chosen size is shared by the setting and every card, and remembered by the browser.
let chosen: ThumbnailSize | undefined;
const listeners = new Set<() => void>();
const currentSize = () =>
  (chosen ??= storedThumbnailSize() ?? DEFAULT_THUMBNAIL_SIZE);
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const useThumbnailSize = () => useSyncExternalStore(subscribe, currentSize);

const sizeLabels: Record<ThumbnailSize, MessageKey> = {
  none: "queue.thumbnail.none",
  small: "queue.thumbnail.small",
  large: "queue.thumbnail.large",
};

/** Three-way setting for the first image of the rows: none, small (default), large. */
export function ThumbnailSetting() {
  const { t } = useI18n();
  const size = useThumbnailSize();
  return (
    <div
      role="radiogroup"
      aria-label={t("queue.thumbnail.title")}
      className="inline-flex flex-wrap items-center gap-1 text-sm"
    >
      <span aria-hidden="true" className="mr-1">
        {t("queue.thumbnail.title")}
      </span>
      {THUMBNAIL_SIZES.map((option) => (
        <label
          key={option}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 md:min-h-8 has-[:checked]:bg-accent-soft has-[:checked]:font-medium has-[:focus-visible]:outline-2"
        >
          <input
            type="radio"
            name="thumbnail-size"
            value={option}
            checked={size === option}
            onChange={() => {
              chosen = option;
              storeThumbnailSize(option);
              listeners.forEach((listener) => listener());
            }}
            className="sr-only"
          />
          {t(sizeLabels[option])}
        </label>
      ))}
    </div>
  );
}

type Phase = "waiting" | "loading" | "ready" | "missing";

/** Same colored tiles as the library: they stay visible while the image is not there. */
const tiles = [
  "from-accent-soft to-side",
  "from-ok-bg to-side",
  "from-warn-bg to-side",
  "from-avatar-bg to-accent-soft",
  "from-hit to-side",
  "from-bad-bg to-side",
];

/**
 * First image of a clip, taken by the browser as in the library. The clip is only
 * asked for (state, then media) once the tile scrolls into view, so a long queue
 * does not fetch a video per row. The width asked for wins over the setting of the list.
 */
export function ClipThumbnail({
  clipId,
  full = false,
}: {
  clipId: number;
  full?: boolean;
}) {
  const { t } = useI18n();
  const setting = useThumbnailSize();
  const chosenSize = full ? "full" : setting;
  const [phase, setPhase] = useState<Phase>("waiting");
  const [stateKnown, setStateKnown] = useState(false);
  const tile = useRef<HTMLSpanElement>(null);
  const seen = phase !== "waiting";

  useEffect(() => {
    const element = tile.current;
    if (seen || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setPhase("loading");
      },
      { rootMargin: "100px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen, chosenSize]);

  // A missing or unreadable original is known from the clip: no media request is
  // made for it, hence no failed request in the console.
  useEffect(() => {
    if (!seen || stateKnown) return;
    let disposed = false;
    void api
      .GET("/api/clips/{id}", { params: { path: { id: clipId } } })
      .then((result) => {
        if (disposed) return;
        const status = result.data?.status;
        if (status === "missing" || status === "unreadable")
          setPhase("missing");
        else setStateKnown(true);
      })
      .catch(() => {
        if (!disposed) setStateKnown(true);
      });
    return () => {
      disposed = true;
    };
  }, [seen, stateKnown, clipId]);

  if (chosenSize === "none") return null;
  const size = chosenSize;
  const shape = { small: "w-16", large: "w-28 md:w-36", full: "w-full" }[size];
  return (
    <span
      ref={tile}
      data-thumbnail={phase}
      data-size={size}
      className={`relative block aspect-video ${shape} overflow-hidden rounded-md border border-line bg-linear-to-br ${tiles[clipId % tiles.length]}`}
    >
      {stateKnown && phase !== "missing" && (
        <video
          src={`/api/clips/${clipId}/media#t=0.1`}
          preload="metadata"
          muted
          playsInline
          aria-hidden="true"
          onLoadedData={() => setPhase("ready")}
          onError={() => setPhase("missing")}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {phase === "missing" && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-1 text-center text-[11px] leading-tight text-mute">
          <ImageOff size={size === "small" ? 14 : 20} aria-hidden="true" />
          <span className={size === "small" ? "sr-only" : undefined}>
            {t("queue.thumbnail.missing")}
          </span>
        </span>
      )}
      {(phase === "waiting" || phase === "loading") && (
        <span className="absolute inset-0 bg-surface/40 motion-safe:animate-pulse" />
      )}
    </span>
  );
}
