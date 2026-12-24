import {
  Link,
  NavLink,
  Outlet,
  useSearchParams,
  useLocation,
} from "react-router";
import { ArrowLeft } from "lucide-react";
import { AddressNotice } from "../components/AddressNotice";
import { buttonClass } from "../components/buttons";
import { Brand } from "../components/Logo";
import { useScreenHeading } from "../components/useDocumentTitle";
import { useI18n } from "../i18n";
import { BellMenu } from "../notifications/BellMenu";
import { NotificationsProvider } from "../notifications/useNotifications";
import { SetupBanner } from "../setup/SetupBanner";
import { AvatarMenu } from "./AvatarMenu";
import { HeaderSearch } from "./HeaderSearch";
import { useSession } from "../session";
import { isAdministrator } from "../roles";
import { NAV_ENTRIES, PHONE_TABS } from "./navigation";
import { TAB_ROOTS } from "./places";
import { usePlaces } from "./usePlaces";
import { useToProcessCount } from "./useToProcessCount";

const sidebarLink =
  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-nav aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink hover:bg-surface";

const tabLink =
  "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[min(0.75rem,3.4vw)] font-medium text-nav aria-[current=page]:text-accent landscape:min-h-11 landscape:flex-row landscape:gap-2";

/**
 * The frame of every signed-in screen: a sidebar with four entries, a header with the search, the
 * Import button and the avatar. On a phone (docs/specs/version-mobile.md), a tab bar where each tab
 * keeps its place, and a compact header: back, the name of the screen, the bell.
 */
export function AppShell() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const libraryAddress =
    location.pathname === "/search" ? `/library${location.search}` : "/library";
  const notice = params.get("notice");
  const { user } = useSession();
  const { tab, inner, openTab, goBack } = usePlaces();
  const heading = useScreenHeading();
  const allowed = (entry: { adminOnly?: boolean }) =>
    !entry.adminOnly || (user !== null && isAdministrator(user));
  const entries = NAV_ENTRIES.filter(allowed);
  const searching = location.pathname === "/search";
  const toProcess = useToProcessCount();
  // The badge of the People entry: hidden to assistive names, given as a description.
  const badge = (to: string, id: string) =>
    to === "/people" && toProcess ? (
      <>
        <b
          aria-hidden="true"
          className="ml-auto rounded-full bg-accent-soft px-2 text-xs text-accent-ink max-md:absolute max-md:top-1 max-md:left-1/2 max-md:ml-2 max-md:px-1.5 max-md:text-[0.625rem] max-md:leading-4 max-md:landscape:static max-md:landscape:ml-0"
        >
          {toProcess}
        </b>
        <span id={id} hidden>
          {t("nav.peopleToProcess", { count: toProcess })}
        </span>
      </>
    ) : null;
  const described = (to: string, id: string) =>
    to === "/people" && toProcess ? id : undefined;
  return (
    <NotificationsProvider>
      <div className="flex min-h-dvh bg-canvas text-ink max-md:pr-[env(safe-area-inset-right)] max-md:pl-[env(safe-area-inset-left)]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
        >
          {t("app.skipToContent")}
        </a>
        <aside className="hidden w-[220px] shrink-0 flex-col gap-1 border-r border-line bg-side px-3 py-5 md:flex">
          <Link to="/library" className="px-2 pb-5" aria-label="Snitch">
            <Brand />
          </Link>
          <nav aria-label={t("nav.label")} className="flex flex-col gap-1">
            {entries.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to === "/library" ? libraryAddress : to}
                className={sidebarLink}
                aria-describedby={described(to, "nav-side-to-process")}
              >
                <Icon className="size-4" />
                {t(label)}
                {badge(to, "nav-side-to-process")}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className={`relative flex items-center gap-3 border-b border-line bg-canvas px-4 py-3 max-md:flex-wrap max-md:gap-x-1 max-md:gap-y-0 max-md:px-2 max-md:pt-[calc(0.375rem+env(safe-area-inset-top))] max-md:pb-1.5 md:px-7 ${
              // The history of an empty search is as long as a page.
              searching && !params.get("q")
                ? ""
                : "max-md:sticky max-md:top-0 max-md:z-30"
            }`}
          >
            {inner && (
              <button
                type="button"
                onClick={goBack}
                aria-label={t("nav.back")}
                className="flex size-11 shrink-0 items-center justify-center rounded-md md:hidden"
              >
                <ArrowLeft className="size-5" aria-hidden="true" />
              </button>
            )}
            {/* The page keeps its own h1 for assistive technology. */}
            <p
              aria-hidden="true"
              className={`m-0 min-w-0 flex-1 truncate text-lg font-semibold md:hidden ${inner ? "" : "pl-2"}`}
            >
              {heading}
            </p>
            <div
              className={`md:contents ${searching ? "max-md:order-last max-md:w-full max-md:px-2 max-md:pb-1.5" : "max-md:hidden"}`}
            >
              <HeaderSearch />
            </div>
            <div className="ml-auto flex items-center gap-3">
              <Link
                to="/import"
                className={`${buttonClass("primary")} max-md:hidden`}
              >
                {t("header.import")}
              </Link>
              <BellMenu />
              <div className="contents max-md:hidden">
                <AvatarMenu />
              </div>
            </div>
          </header>
          <main
            id="main"
            tabIndex={-1}
            className="flex-1 outline-none max-md:pb-[calc(5rem+env(safe-area-inset-bottom))]"
          >
            <div className={inner ? "max-md:hidden" : undefined}>
              <SetupBanner />
            </div>
            {notice && (
              <AddressNotice
                code={notice}
                onDismiss={() => {
                  const next = new URLSearchParams(params);
                  next.delete("notice");
                  setParams(next, { replace: true });
                }}
              />
            )}
            <Outlet />
          </main>
        </div>
        <nav
          aria-label={t("nav.label")}
          className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-side pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
        >
          {PHONE_TABS.filter(allowed).map(
            ({ tab: name, label, icon: Icon }) => {
              const to = TAB_ROOTS[name];
              return (
                <Link
                  key={name}
                  to={to}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey)
                      return;
                    event.preventDefault();
                    openTab(name);
                  }}
                  aria-current={name === tab ? "page" : undefined}
                  className={tabLink}
                  aria-describedby={described(to, "nav-tab-to-process")}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {t(label)}
                  {badge(to, "nav-tab-to-process")}
                </Link>
              );
            },
          )}
        </nav>
      </div>
    </NotificationsProvider>
  );
}
