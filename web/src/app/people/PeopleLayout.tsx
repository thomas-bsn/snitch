import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useSearchParams,
} from "react-router";
import { useDocumentTitle } from "../components/useDocumentTitle";
import { useI18n } from "../i18n";
import type { MessageKey } from "../i18n/messages";
import { useToProcessCount } from "../shell/useToProcessCount";
import { fetchPersonPage, fetchVoiceGroups } from "./peopleApi";

/** The slot of the title row where the directory puts its search and its creation button. */
export type PeopleOutletContext = { actionsSlot: HTMLElement | null };

/** Totals shown beside the tab names; a failed read hides them. */
function useTabTotals(pathname: string) {
  const [persons, setPersons] = useState<number>();
  const [groups, setGroups] = useState<number>();
  useEffect(() => {
    let current = true;
    void fetchPersonPage("", 1, 1).then((r) => {
      if (current) setPersons(r.ok ? r.value.total : undefined);
    });
    void fetchVoiceGroups(1, 1).then((r) => {
      if (current) setGroups(r.ok ? r.value.total : undefined);
    });
    return () => {
      current = false;
    };
  }, [pathname]);
  return { persons, groups };
}

type PeopleTab = { path: string; label: MessageKey };

/** The sections of the People screen, in order; each one is an address. */
export const PEOPLE_TABS: PeopleTab[] = [
  { path: "", label: "people.tabs.persons" },
  { path: "verification", label: "people.tabs.verification" },
  { path: "groups", label: "people.tabs.groups" },
];

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 max-md:px-2 font-medium whitespace-nowrap md:h-10 ${
    isActive
      ? "border-accent text-ink"
      : "border-transparent text-mute hover:text-ink"
  }`;

/** The People screen: a title, its sections as a tab bar, and the section below. */
export function PeopleLayout() {
  const { t } = useI18n();
  useDocumentTitle(t("pages.people.title"));
  // The record of a Person lives under /people/:id, so the first tab stays current there.
  const { pathname } = useLocation();
  const toProcess = useToProcessCount();
  const totals = useTabTotals(pathname);
  const [params] = useSearchParams();
  // The processing screen of a clip takes the whole section: its own header replaces the title and the tabs.
  const processing =
    /^\/people\/verification\/?$/.test(pathname) &&
    (params.has("clip") || params.has("case"));
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);
  const onPersons = !/^\/people\/(verification|groups)(\/|$)/.test(pathname);
  return (
    <section className="flex flex-col gap-4 px-4 py-6 max-md:py-4 md:px-7">
      {!processing && (
        <div className="flex flex-wrap items-center gap-3 max-md:not-has-[button]:contents">
          <h1 className="m-0 flex-1 text-[22px] font-semibold max-md:sr-only">
            {t("pages.people.title")}
          </h1>
          <div ref={setActionsSlot} className="contents" />
        </div>
      )}
      {!processing && (
        <nav
          aria-label={t("people.tabsLabel")}
          tabIndex={0}
          className="relative -mx-4 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0"
        >
          <ul className="m-0 flex list-none gap-1 p-0">
            {PEOPLE_TABS.map((tab) => (
              <li key={tab.path}>
                {tab.path === "" ? (
                  <Link
                    to="/people"
                    aria-current={onPersons ? "page" : undefined}
                    className={tabClass({ isActive: onPersons })}
                  >
                    {t(tab.label)}
                    {totals.persons !== undefined && (
                      <span className="text-xs text-mute">
                        {totals.persons}
                      </span>
                    )}
                  </Link>
                ) : (
                  <NavLink to={`/people/${tab.path}`} end className={tabClass}>
                    {t(tab.label)}
                    {tab.path === "verification" && toProcess !== undefined && (
                      <b className="rounded-full bg-warn-bg px-2 text-xs font-normal text-warn-fg">
                        {toProcess}
                      </b>
                    )}
                    {tab.path === "groups" && totals.groups !== undefined && (
                      <span className="text-xs text-mute">{totals.groups}</span>
                    )}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Outlet context={{ actionsSlot } satisfies PeopleOutletContext} />
    </section>
  );
}
