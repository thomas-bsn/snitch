import type { MessageKey } from "../i18n/messages";

export type AdminScreen = {
  /** Address of the screen; the addresses below it belong to it unless another screen claims them. */
  to: string;
  label: MessageKey;
};

export type AdminGroup = {
  id: string;
  label: MessageKey;
  screens: AdminScreen[];
};

/** The administration menu: every screen App.tsx mounts under /admin, in its group. */
export const ADMIN_GROUPS: AdminGroup[] = [
  {
    id: "machines",
    label: "admin.groups.machines",
    screens: [
      { to: "/admin/workers", label: "admin.screens.workers" },
      { to: "/admin/worker-updates", label: "admin.screens.workerUpdates" },
    ],
  },
  {
    id: "analysis",
    label: "admin.groups.analysis",
    screens: [
      { to: "/admin/transcription", label: "admin.screens.transcription" },
      {
        to: "/admin/transcription/vocabulary",
        label: "admin.screens.vocabulary",
      },
      { to: "/admin/voice", label: "admin.screens.voice" },
      { to: "/admin/benchmark", label: "admin.screens.benchmark" },
      {
        to: "/admin/benchmark/results",
        label: "admin.screens.benchmarkResults",
      },
      { to: "/admin/semantic", label: "admin.screens.semantic" },
    ],
  },
  {
    id: "library",
    label: "admin.groups.library",
    screens: [
      { to: "/admin/folders", label: "admin.screens.folders" },
      { to: "/admin/metadata", label: "admin.screens.metadata" },
    ],
  },
  {
    id: "access",
    label: "admin.groups.access",
    screens: [
      { to: "/admin/users", label: "admin.screens.members" },
      { to: "/admin/users/signups", label: "admin.screens.signups" },
      { to: "/admin/users/person-links", label: "admin.screens.personLinks" },
      { to: "/admin/notifications", label: "admin.screens.notifications" },
      { to: "/admin/exports", label: "admin.screens.exports" },
    ],
  },
];

/** The screen an address belongs to: the closest one, so /admin/workers/12 is still Workers. */
export function currentScreen(pathname: string): AdminScreen | undefined {
  return ADMIN_GROUPS.flatMap((group) => group.screens)
    .filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
}
