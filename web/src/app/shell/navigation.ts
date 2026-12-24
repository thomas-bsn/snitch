import {
  Ellipsis,
  Library,
  ListChecks,
  Search,
  Upload,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "../i18n/messages";
import type { Tab } from "./places";

export type NavEntry = {
  to: string;
  label: MessageKey;
  icon: LucideIcon;
  /** Shown to administrators and the super-administrator only. */
  adminOnly?: boolean;
};

/** The entries of the sidebar. */
export const NAV_ENTRIES: NavEntry[] = [
  { to: "/library", label: "nav.library", icon: Library },
  { to: "/people", label: "nav.people", icon: Users },
  { to: "/import", label: "nav.import", icon: Upload },
  { to: "/queue", label: "nav.queue", icon: ListChecks, adminOnly: true },
];

/** The tabs of a phone; what the sidebar has more is under "More". */
export const PHONE_TABS: (Omit<NavEntry, "to"> & { tab: Tab })[] = [
  { tab: "clips", label: "nav.tabClips", icon: Library },
  { tab: "search", label: "nav.search", icon: Search },
  { tab: "people", label: "nav.people", icon: Users },
  { tab: "queue", label: "nav.tabQueue", icon: ListChecks, adminOnly: true },
  { tab: "more", label: "nav.more", icon: Ellipsis },
];
