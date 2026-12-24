import {
  Bell,
  ChevronRight,
  LogOut,
  Settings,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useI18n } from "../i18n";
import { useNotifications } from "../notifications/useNotifications";
import { Page } from "../pages/pages";
import { LANGUAGES, THEMES } from "../preferences";
import { isAdministrator, roleLabelKey } from "../roles";
import { useSession } from "../session";
import { useTheme } from "../theme";
import { themeChoices } from "./AvatarMenu";

const row =
  "flex min-h-14 w-full items-center gap-3 border-b border-line text-left text-base";

/** One choice among a few, as a row of buttons: native radios, so that arrows and names come free. */
function Choice<T extends string>({
  legend,
  name,
  value,
  options,
  onChoose,
}: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChoose: (value: T) => void;
}) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="p-0 pb-1.5 text-sm font-medium text-mute">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-11 flex-1 items-center justify-center rounded-lg border border-line-strong px-3 font-medium text-nav has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChoose(option.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The last tab of a phone: what the sidebar and the profile menu give on a wider screen. */
export function MorePage() {
  const { t, language } = useI18n();
  const { user, logout, chooseLanguage } = useSession();
  const { theme, setTheme } = useTheme();
  const { list } = useNotifications();
  if (!user) return null;
  const links: { to: string; icon: typeof Bell; label: ReactNode }[] = [
    { to: "/import", icon: Upload, label: t("nav.import") },
    { to: "/notifications", icon: Bell, label: t("notifications.title") },
    ...(isAdministrator(user)
      ? [
          {
            to: "/admin",
            icon: ShieldCheck,
            label: t("menu.administration"),
          },
        ]
      : []),
    { to: "/account", icon: Settings, label: t("menu.account") },
  ];
  return (
    <Page title={t("nav.more")}>
      <div className="flex max-w-xl flex-col gap-6">
        <ul role="list" className="m-0 list-none p-0">
          {links.map(({ to, icon: Icon, label }) => (
            <li key={to}>
              <Link to={to} className={row}>
                <Icon className="size-5 shrink-0 text-nav" aria-hidden="true" />
                <span className="min-w-0 flex-1">{label}</span>
                {to === "/notifications" && !!list?.unread && (
                  <span className="text-sm text-mute">
                    {t("notifications.unreadCount", { count: list.unread })}
                  </span>
                )}
                <ChevronRight
                  className="size-4 shrink-0 text-mute"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
        <Choice
          legend={t("menu.theme")}
          name="theme"
          value={theme}
          options={THEMES.map((value) => ({
            value,
            label: t(themeChoices[value].label),
          }))}
          onChoose={setTheme}
        />
        <Choice
          legend={t("menu.language")}
          name="language"
          value={language}
          options={LANGUAGES.map((value) => ({
            value,
            label: t(`language.${value}`),
          }))}
          onChoose={(value) => void chooseLanguage(value)}
        />
        <div>
          <p className="m-0 text-sm break-words text-mute">
            {user.display_name ?? user.username} · {t(roleLabelKey(user))}
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className={`${row} border-b-0`}
          >
            <LogOut className="size-5 shrink-0 text-nav" aria-hidden="true" />
            {t("menu.signOut")}
          </button>
        </div>
      </div>
    </Page>
  );
}
