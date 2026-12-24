import { SegmentActions } from "./SegmentActions";
import type { components } from "../../api.gen";
import { useFormatDate } from "../admin/format";
import { Pencil } from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { buttonClass } from "../components/buttons";
import { usePhone } from "../shell/usePhone";
import { useLoaded } from "../api/loaded";
import { useI18n } from "../i18n";
import { formatTimecode } from "./clipFormat";
import { fetchSegmentHistory, type TranscriptSegment } from "./libraryApi";
import { SPEAKER_LOOKS, speakerState } from "./speakerState";

/** Every track a passage was captured on; the grouped ones with the acoustic proof. */
function SourceProvenance({ segment }: { segment: TranscriptSegment }) {
  const { t } = useI18n();
  const sources = segment.sources ?? [];
  if (sources.length < 2) return null;
  const proofs = new Map(
    (segment.grouping ?? []).map((g) => [g.source.track_index, g]),
  );
  return (
    <details className="mt-1 text-xs text-mute">
      <summary className="cursor-pointer max-md:py-3.5">
        {t("clip.transcript.sourcesSummary", { count: sources.length })}
      </summary>
      <ul className="m-0 mt-1 list-none p-0">
        {sources.map((source, position) => {
          const proof = proofs.get(source.track_index);
          return (
            <li key={`${source.job_id}-${source.segment_index}`}>
              <span className="font-medium">
                {t("clip.transcript.sourceTrack", {
                  track: source.track_index,
                })}
              </span>
              {" — "}
              {proof
                ? t(
                    proof.strategy === "gain"
                      ? "clip.transcript.sourceGain"
                      : "clip.transcript.sourceExact",
                    {
                      gain: (proof.gain ?? 1).toFixed(2),
                      from: formatTimecode(proof.matched_start),
                      to: formatTimecode(proof.matched_end),
                    },
                  )
                : position === 0 &&
                  t("clip.transcript.sourceRetained", {
                    track: source.track_index,
                  })}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function SpeakerCorrection({
  clipId,
  index,
  version,
}: {
  clipId: number;
  index: number;
  version: number;
}) {
  const { t } = useI18n();
  const format = useFormatDate();
  const { state } = useLoaded(
    useCallback(async () => {
      try {
        return await fetchSegmentHistory(clipId, index);
      } catch {
        return { ok: false as const, code: "unavailable" };
      }
    }, [clipId, index, version]),
  );
  if (state.status !== "ready") return null;
  const event = state.value.items.find((entry) => entry.kind === "speaker");
  return event ? (
    <p className="mt-1 text-xs text-mute">
      {t("segmentEdit.speakerBy", {
        author: event.author.username,
        date: format(event.created_at),
      })}
    </p>
  ) : null;
}

/** The speaker of a segment or of one of its parts, with how settled it is. */
function SpeakerChip({
  speaker,
}: {
  speaker: Parameters<typeof speakerState>[0] &
    Pick<TranscriptSegment, "local_speaker_person_name">;
}) {
  const { t } = useI18n();
  const state = speakerState(speaker);
  if (!state) return null;
  const name =
    speaker.local_speaker_person_name ??
    speaker.local_speaker_label ??
    t("clip.transcript.unknownSpeaker");
  return (
    <div className="mb-1 flex flex-wrap items-center gap-2 max-md:mb-0">
      <span
        className={`inline-flex w-fit [overflow-wrap:anywhere] rounded-full px-2 py-0.5 text-xs font-medium ${
          state === "suggestion"
            ? "border border-dashed border-accent text-accent-ink"
            : speaker.local_speaker_person_name
              ? "bg-accent-soft text-accent-ink"
              : "bg-side text-mute"
        }`}
      >
        {state === "suggestion" ? `${name} ?` : name}
      </span>
      <span className="sr-only">{t(SPEAKER_LOOKS[state].label)}</span>
    </div>
  );
}

/** On a phone the speaker shares the first line with the timecode and the corrections. */
const speakerLine =
  "max-md:flex max-md:min-h-11 max-md:items-center max-md:pr-20";

const Segment = memo(function Segment({
  segment,
  active,
  onSeek,
  clipId,
  jobId,
  speakers,
  onChanged,
}: {
  clipId: number;
  jobId?: number;
  speakers: NonNullable<
    components["schemas"]["Transcription"]["local_speakers"]
  >;
  onChanged: () => void;
  segment: TranscriptSegment;
  active: boolean;
  onSeek: (seconds: number) => void;
}) {
  const { t } = useI18n();
  const formatDate = useFormatDate();
  const time = formatTimecode(segment.start);
  const parts = segment.parts ?? [];
  return (
    <li
      aria-current={active ? "true" : undefined}
      // The margins are what covers the page: the header and the video above, the tab bar below.
      className={`group relative flex gap-3 border-b border-line px-4 py-3 max-md:py-1.5 max-md:portrait:scroll-mt-[calc(3.5rem+56.25vw)] max-md:portrait:scroll-mb-16 md:pr-[4.5rem] ${active ? "bg-hit" : ""}`}
    >
      <button
        type="button"
        onClick={() => onSeek(segment.start)}
        aria-label={t("clip.transcript.play", { time })}
        className="h-8 min-w-12 max-md:h-11 shrink-0 self-start rounded px-1.5 text-xs text-accent-ink tabular-nums hover:bg-accent-soft md:h-6"
      >
        {time}
      </button>
      <div className="min-w-0 flex-1">
        {parts.length > 1 ? (
          <ol
            aria-label={t("clip.transcript.partsLabel")}
            className="m-0 flex list-none flex-col gap-2 p-0"
          >
            {parts.map((part, position) => (
              <li key={position}>
                <div className={speakerLine}>
                  <SpeakerChip speaker={part} />
                </div>
                <p className="m-0 leading-relaxed max-md:text-base">
                  {part.words.map((word) => word.word.trim()).join(" ")}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <>
            <div className={speakerLine}>
              <SpeakerChip speaker={segment} />
            </div>
            <p className="m-0 leading-relaxed max-md:text-base">
              {segment.text}
            </p>
          </>
        )}
        {segment.corrected && (
          <p className="mt-1 text-xs text-mute">
            {t("segmentEdit.original", { text: segment.original_text ?? "" })}
          </p>
        )}
        {segment.local_speaker_corrected && segment.index !== undefined && (
          <SpeakerCorrection
            clipId={clipId}
            index={segment.index}
            version={segment.correction_version ?? 0}
          />
        )}
        {segment.corrected && (
          <p className="mt-1 flex items-center gap-1 text-xs text-mute">
            <Pencil className="size-3" aria-hidden="true" />
            {segment.corrected_at && (
              <span>{formatDate(segment.corrected_at)} · </span>
            )}
            {segment.corrected_by
              ? t("clip.transcript.textCorrected", {
                  author: segment.corrected_by,
                })
              : t("clip.transcript.textCorrectedAnon")}
          </p>
        )}
        <SourceProvenance segment={segment} />
        <SegmentActions
          clipId={clipId}
          jobId={jobId}
          segment={segment}
          speakers={speakers}
          onChanged={onChanged}
        />
      </div>
    </li>
  );
});

/** Whether a line can be read: in the window, and not under the video or the tab bar. */
function inSight(line: Element | undefined) {
  if (!line) return false;
  const box = line.getBoundingClientRect();
  return line.contains(
    document.elementFromPoint(box.left + 4, (box.top + box.bottom) / 2),
  );
}

/** The transcript, segment by segment, with the speaker and how settled it is. */
export function TranscriptTab({
  segments,
  playhead,
  onSeek,
  clipId,
  jobId,
  speakers,
  onChanged,
  videoRef,
}: {
  clipId: number;
  jobId?: number;
  speakers: NonNullable<
    components["schemas"]["Transcription"]["local_speakers"]
  >;
  onChanged: () => void;
  /** The player: on a phone, the text follows it while it plays. */
  videoRef: RefObject<HTMLVideoElement | null>;
  segments: TranscriptSegment[];
  playhead: number;
  onSeek: (seconds: number) => void;
}) {
  const { t } = useI18n();
  const phone = usePhone();
  const list = useRef<HTMLOListElement>(null);
  // The segment being played is the last one that has started.
  let activeIndex = -1;
  segments.forEach((segment, index) => {
    if (segment.start <= playhead) activeIndex = index;
  });

  // On a phone the text follows the playback as long as the line played is on screen: scrolling
  // away from it stops there, until the person scrolls back to it or asks for it.
  const [away, setAway] = useState(false);
  const lineRef = useRef<Element>(undefined);
  // Set while the page scrolls by itself: that scroll says nothing of what is being read.
  const ours = useRef(false);
  const goToLine = useCallback(() => {
    lineRef.current?.scrollIntoView({
      block: "center",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    ours.current = !inSight(lineRef.current);
  }, []);
  useEffect(() => {
    if (!phone) return;
    const scrolled = () => {
      const seen = inSight(lineRef.current);
      if (seen) ours.current = false;
      if (!ours.current) setAway(!seen);
    };
    const taken = () => (ours.current = false);
    // Captured: lying on its side, the phone scrolls the panel and not the page.
    const options = { passive: true, capture: true };
    window.addEventListener("scroll", scrolled, options);
    window.addEventListener("touchmove", taken, options);
    window.addEventListener("wheel", taken, options);
    return () => {
      window.removeEventListener("scroll", scrolled, options);
      window.removeEventListener("touchmove", taken, options);
      window.removeEventListener("wheel", taken, options);
    };
  }, [phone]);
  useEffect(() => {
    const line = list.current?.children[activeIndex];
    if (line === lineRef.current) return;
    const before = lineRef.current ?? line;
    lineRef.current = line;
    if (!phone || !line || away) return;
    if (!videoRef.current || videoRef.current.paused) return;
    if (list.current?.querySelector("form")) return;
    if (ours.current || inSight(before)) goToLine();
    else setAway(true);
  }, [activeIndex, phone, videoRef, away, goToLine]);

  if (segments.length === 0) {
    return <p className="p-4 text-mute">{t("clip.transcript.empty")}</p>;
  }
  return (
    <>
      <ol
        ref={list}
        aria-label={t("clip.transcript.listLabel")}
        className="m-0 flex list-none flex-col p-0"
      >
        {segments.map((segment, index) => (
          <Segment
            key={segment.index ?? index}
            segment={segment}
            clipId={clipId}
            jobId={jobId}
            speakers={speakers}
            onChanged={onChanged}
            active={index === activeIndex}
            onSeek={onSeek}
          />
        ))}
      </ol>
      {phone && away && playhead > 0 && (
        <button
          type="button"
          onClick={() => {
            setAway(false);
            goToLine();
            // The button goes away: the focus lands on the line it led to.
            lineRef.current
              ?.querySelector("button")
              ?.focus({ preventScroll: true });
          }}
          className={`${buttonClass("primary")} fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 shadow-pop`}
        >
          {t("clip.transcript.follow")}
        </button>
      )}
    </>
  );
}
