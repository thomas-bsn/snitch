import { ChevronDown, ChevronRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router";
import { RenderBoundary } from "../components/RenderBoundary";
import { useDocumentTitle } from "../components/useDocumentTitle";
import { useI18n } from "../i18n";
import { notificationAddress } from "../notifications/notificationsApi";
import { useNotifications } from "../notifications/useNotifications";
import { usePhone } from "../shell/usePhone";
import { ADMIN_GROUPS, currentScreen } from "./screens";

/** The screens an active notification leads to: live, already loaded for the bell. */
function useAttention(): Set<string> {
  const { list } = useNotifications();
  return new Set(
    list?.items
      .filter((item) => item.state === "active")
      .map(notificationAddress),
  );
}

/** Names the browser tab after the menu entry; placed before the screen, which may name it more precisely. */
function ScreenTitle({ title }: { title: string }) {
  useDocumentTitle(title);
  return null;
}

/** The address of the administration itself: its menu on a phone, else its first screen. */
export function AdminIndex() {
  return usePhone() ? null : <Navigate to="workers" replace />;
}

/**
 * The administration: a side menu of grouped screens and the chosen screen. Below the lg width the
 * same menu folds under a button that names the current screen; on a phone it is a screen of its
 * own, that the header leads back to. Reserved to administrators (the route guards it).
 */
export function AdminLayout() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLButtonElement>(null);
  const attention = useAttention();
  const current = currentScreen(pathname);
  const phone = usePhone();
  const menu = phone && /^\/admin\/?$/.test(pathname);
  const title = t(current?.label ?? "admin.title");

  function close() {
    setOpen(false);
    // Without effect on a wide window, where the button is not displayed.
    picker.current?.focus();
  }

  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-61px)] lg:grid-cols-[230px_minmax(0,1fr)]">
      <div
        className={`border-line px-4 pt-6 md:px-7 lg:border-r lg:px-3 lg:pt-0 ${menu ? "max-md:pt-3" : "max-md:pt-0"}`}
      >
        <div className="lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto lg:py-5">
          <h1 className="pb-3 text-base font-semibold max-md:sr-only lg:px-3">
            {t("admin.title")}
          </h1>
          <nav
            aria-label={t("admin.menuLabel")}
            className={phone && !menu ? "hidden" : undefined}
            onKeyDown={(event) => {
              if (event.key === "Escape" && open) close();
            }}
          >
            <button
              ref={picker}
              type="button"
              aria-expanded={open}
              aria-controls={`${id}-menu`}
              onClick={() => setOpen(!open)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line-strong bg-surface px-3 text-left font-medium max-md:hidden lg:hidden"
            >
              {title}
              <ChevronDown
                aria-hidden="true"
                className={`size-4 shrink-0 text-mute motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>
            <div
              id={`${id}-menu`}
              className={`${open ? "mt-2 rounded-lg border border-line p-2" : "hidden"} max-md:mt-0 max-md:block max-md:border-0 max-md:p-0 lg:mt-0 lg:block lg:border-0 lg:p-0`}
            >
              {ADMIN_GROUPS.map((group) => (
                <div key={group.id} className="mb-4 last:mb-0">
                  <p
                    id={`${id}-${group.id}`}
                    className="px-3 pb-1 text-xs font-medium text-mute max-md:px-0 max-md:text-sm"
                  >
                    {t(group.label)}
                  </p>
                  <ul
                    role="list"
                    aria-labelledby={`${id}-${group.id}`}
                    className="list-none"
                  >
                    {group.screens.map(({ to, label }) => (
                      <li key={to}>
                        <Link
                          to={to}
                          aria-current={to === current?.to ? "page" : undefined}
                          onClick={() => open && close()}
                          className="flex min-h-11 items-center justify-between gap-2 rounded-md px-3 text-nav hover:bg-side aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent-ink max-md:min-h-13 max-md:rounded-none max-md:border-b max-md:border-line max-md:px-0 max-md:text-base lg:min-h-9"
                        >
                          {t(label)}
                          {attention.has(to) && (
                            <span
                              title={t("admin.attention")}
                              className="size-2 shrink-0 rounded-full bg-warn-fg max-md:ml-auto"
                            >
                              <span className="sr-only">
                                {t("admin.attention")}
                              </span>
                            </span>
                          )}
                          <ChevronRight
                            aria-hidden="true"
                            className="size-4 shrink-0 text-mute md:hidden"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </nav>
        </div>
      </div>
      <div
        className={`min-w-0 px-4 py-6 max-md:py-4 md:px-7 lg:px-8 ${menu ? "hidden" : ""}`}
      >
        <ScreenTitle title={title} />
        <RenderBoundary resetKey={pathname}>
          <Outlet />
        </RenderBoundary>
      </div>
    </div>
  );
}
