import type { ReactNode } from "react";

/**
 * Measures of several models side by side stay a table: the columns are what is compared. On a narrow window it
 * scrolls in its own region, reachable from the keyboard, never the page.
 */
export function MetricTable({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative overflow-x-auto"
    >
      <table
        className={`w-full border-collapse ${wide ? "min-w-[760px]" : ""}`}
      >
        {children}
      </table>
    </div>
  );
}
