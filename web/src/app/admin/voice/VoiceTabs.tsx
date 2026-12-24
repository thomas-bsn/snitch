import { useEffect, useRef } from "react";

/** A strip of tabs: arrows, Home and End move between them. On a phone it scrolls sideways on its own. */
export function VoiceTabs<K extends string>({
  id,
  label,
  tabs,
  current,
  onChange,
}: {
  /** The panel shown under the strip has the id `{id}-panel`. */
  id: string;
  label: string;
  tabs: { key: K; label: string }[];
  current: K;
  onChange: (key: K) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  // Only the strip moves: scrollIntoView would also scroll the page when the screen opens.
  useEffect(() => {
    const tab = document.getElementById(`${id}-${current}`);
    if (!strip.current || !tab) return;
    strip.current.scrollLeft =
      tab.offsetLeft - (strip.current.clientWidth - tab.offsetWidth) / 2;
  }, [id, current]);
  return (
    <div
      ref={strip}
      className="relative flex overflow-x-auto border-b border-line"
      role="tablist"
      aria-label={label}
      onKeyDown={(e) => {
        const index = tabs.findIndex(({ key }) => key === current);
        const next =
          e.key === "ArrowRight"
            ? (index + 1) % tabs.length
            : e.key === "ArrowLeft"
              ? (index + tabs.length - 1) % tabs.length
              : e.key === "Home"
                ? 0
                : e.key === "End"
                  ? tabs.length - 1
                  : -1;
        if (next < 0) return;
        e.preventDefault();
        onChange(tabs[next].key);
        document.getElementById(`${id}-${tabs[next].key}`)?.focus();
      }}
    >
      {tabs.map((tab) => (
        <button
          type="button"
          key={tab.key}
          id={`${id}-${tab.key}`}
          role="tab"
          aria-selected={current === tab.key}
          aria-controls={current === tab.key ? `${id}-panel` : undefined}
          tabIndex={current === tab.key ? 0 : -1}
          onClick={() => onChange(tab.key)}
          className="min-h-11 shrink-0 border-b-2 border-transparent px-3 whitespace-nowrap text-mute -outline-offset-2 hover:text-ink aria-selected:border-accent aria-selected:font-medium aria-selected:text-ink"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
