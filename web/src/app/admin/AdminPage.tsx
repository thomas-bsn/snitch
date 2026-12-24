import { ArrowLeft, OctagonAlert, TriangleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Link } from "react-router";
import type { useLoaded } from "../api/loaded";
import { ErrorAlert } from "../components/Alert";
import { buttonClass } from "../components/buttons";
import {
  useDocumentTitle,
  useScreenHeading,
} from "../components/useDocumentTitle";
import { useI18n } from "../i18n";

// The template of the administration screens; its rules are in docs/specs/refonte-admin.md.

/** One screen: its title, what it is for, its state, its main action, then its content. */
export function AdminPage({
  title,
  lead,
  status,
  action,
  back,
  children,
}: {
  title: string;
  lead?: string;
  /** The state of the thing shown, next to the title. */
  status?: ReactNode;
  /** The main action, or none. */
  action?: ReactNode;
  /** The list a detail screen belongs to. */
  back?: { to: string; label: string };
  children: ReactNode;
}) {
  useDocumentTitle(title);
  // The header of a phone already shows the title, whole or cut.
  const shown = useScreenHeading() === title;
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      {back && (
        <Link
          to={back.to}
          className="-my-2 inline-flex min-h-11 items-center gap-1.5 self-start text-accent-ink hover:underline max-md:hidden"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {back.label}
        </Link>
      )}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2
              className={`min-w-0 text-[22px] font-semibold break-words ${shown ? "max-md:sr-only" : ""}`}
            >
              {title}
            </h2>
            {status}
          </div>
          {lead && <p className="mt-1 text-mute">{lead}</p>}
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

const NOTICES = {
  warn: { icon: TriangleAlert, className: "bg-warn-bg text-warn-fg" },
  bad: { icon: OctagonAlert, className: "bg-bad-bg text-bad-fg" },
};

/** What needs attention on the screen and what to do about it, above its content. */
export function DiagnosticNotice({
  tone,
  role = "status",
  children,
}: {
  tone: keyof typeof NOTICES;
  role?: "status" | "alert" | "note";
  children: ReactNode;
}) {
  const { icon: Icon, className } = NOTICES[tone];
  return (
    <div
      role={role}
      className={`flex items-start gap-2 rounded-lg px-3 py-2.5 ${className}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1 break-words">{children}</div>
    </div>
  );
}

/** A titled part of a screen, separated by a line: a region a screen reader can reach. */
export function AdminSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 border-t border-line pt-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={id} className="text-base font-semibold">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The look of a text field or a list in a setting row. */
export const controlClass =
  "h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 text-ink read-only:bg-side read-only:text-mute disabled:bg-side disabled:text-mute md:h-9";

/** One setting: its name and its help on the left, its control on the right (below on a phone). */
export function SettingRow({
  label,
  help,
  inline,
  children,
}: {
  label: string;
  help?: ReactNode;
  /** A small control stays on the right on a phone too. */
  inline?: boolean;
  /** Draws the control, tied to the label and the help by the attributes it receives. */
  children: (field: { id: string; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  return (
    <div
      className={`grid items-center gap-2 border-b border-line py-3 last:border-0 md:gap-6 ${inline ? "grid-cols-[minmax(0,1fr)_auto]" : "md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]"}`}
    >
      <div>
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {help && (
          <div id={`${id}-help`} className="mt-0.5 text-mute">
            {help}
          </div>
        )}
      </div>
      {children({ id, "aria-describedby": help ? `${id}-help` : undefined })}
    </div>
  );
}

/** A setting that is on or off. */
export function ToggleRow({
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  help?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <SettingRow label={label} help={help} inline>
      {(field) => (
        // The label only widens the target around the box; its name comes from the row.
        <label
          htmlFor={field.id}
          className="flex size-11 items-center justify-end"
        >
          <input
            {...field}
            type="checkbox"
            className="size-4"
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
          />
        </label>
      )}
    </SettingRow>
  );
}

/** The things a screen lists, one ItemRow each. */
export function ItemList({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <ul role="list" aria-label={label} className="list-none">
      {children}
    </ul>
  );
}

/** One thing: its name, what is known of it, its state, its action. */
export function ItemRow({
  name,
  meta,
  status,
  action,
}: {
  name: ReactNode;
  meta?: ReactNode;
  status?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 last:border-0">
      <div className="min-w-0 flex-1 basis-52">
        <p className="font-medium break-words">{name}</p>
        {meta && <div className="text-mute break-words">{meta}</div>}
      </div>
      {status}
      {action}
    </li>
  );
}

/** Names and values that cannot be edited. */
export function Facts({ children }: { children: ReactNode }) {
  return (
    // Too narrow for two columns, a large text on a phone: the value goes under its name.
    <div className="@container">
      <dl className="grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-6 gap-y-1.5 @max-3xs:grid-cols-1">
        {children}
      </dl>
    </div>
  );
}

export function Fact({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="text-mute">{label}</dt>
      <dd className="break-words">{children}</dd>
    </>
  );
}

/** What most people never change, folded at the end of a screen or a section. */
export function AdvancedSettings({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-3 font-medium md:min-h-9 md:py-2">
        {label ?? t("admin.advanced")}
      </summary>
      <div className="flex flex-col gap-3 pt-1">{children}</div>
    </details>
  );
}

/** Nothing to show yet: why, and what to do about it. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong p-6 text-mute">
      {children}
    </div>
  );
}

/** The last read failed: what was read before stays on the screen, and this says so. */
export function StaleNotice({
  code,
  onRetry,
}: {
  code: string;
  onRetry: () => void;
}) {
  const { t, error } = useI18n();
  return (
    <DiagnosticNotice tone="warn">
      <p>{t("admin.stale")}</p>
      <p>{error(code)}</p>
      <button
        type="button"
        className={`${buttonClass()} self-start`}
        onClick={onRetry}
      >
        {t("admin.retry")}
      </button>
    </DiagnosticNotice>
  );
}

/** What comes from the server: a loading text, an error with a way to try again, or the content. */
export function Loaded<T>({
  state,
  loading,
  onRetry,
  children,
}: {
  state: ReturnType<typeof useLoaded<T>>["state"];
  loading?: string;
  onRetry: () => void;
  children: (value: T) => ReactNode;
}) {
  const { t, error } = useI18n();
  if (state.status === "loading")
    return (
      <p role="status" className="text-mute">
        {loading ?? t("app.loading")}
      </p>
    );
  if (state.status === "failed")
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorAlert>{error(state.code)}</ErrorAlert>
        <button type="button" className={buttonClass()} onClick={onRetry}>
          {t("admin.retry")}
        </button>
      </div>
    );
  return (
    <>
      {state.stale && <StaleNotice code={state.stale} onRetry={onRetry} />}
      {children(state.value)}
    </>
  );
}
