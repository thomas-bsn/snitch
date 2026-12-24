import { currentScreen } from "../admin/screens";
import { backAddress } from "../library/clipOrigin";

/** The tabs of a phone, with the address each one starts from. */
export const TAB_ROOTS = {
  clips: "/library",
  search: "/search",
  people: "/people",
  queue: "/queue",
  more: "/more",
} as const;
export type Tab = keyof typeof TAB_ROOTS;

/** The tab an address belongs to; null for a clip, which stays in the tab that opened it. */
export function tabOf(pathname: string): Tab | null {
  const [, first] = pathname.split("/");
  if (first === "library") return "clips";
  if (first === "search" || first === "people" || first === "queue")
    return first;
  if (["more", "import", "notifications", "account", "admin"].includes(first))
    return "more";
  return null;
}

/** The screen above an inner one, when nothing better is known; null at the root of a tab. */
export function parentOf(
  pathname: string,
  search: string,
  state: unknown,
): string | null {
  const params = new URLSearchParams(search);
  const path = pathname.replace(/(.)\/+$/, "$1");
  if (path === "/library") {
    const folder = (params.get("folder") ?? "").replace(/^\/+|\/+$/g, "");
    if (!folder) return null;
    const above = folder.split("/").slice(0, -1).join("/");
    params.delete("page");
    if (above) params.set("folder", above);
    else params.delete("folder");
    return `/library${params.size ? `?${params}` : ""}`;
  }
  if (["/search", "/queue", "/more", "/people"].includes(path)) return null;
  if (path === "/people/verification" || path === "/people/groups")
    return ["clip", "case", "voice"].some((key) => params.has(key))
      ? path
      : null;
  if (path.startsWith("/people/")) return "/people";
  if (path.startsWith("/clips/")) return backAddress(state);
  if (path.startsWith("/admin/")) {
    if (params.has("run")) return path;
    const screen = currentScreen(path);
    return screen && screen.to !== path ? screen.to : "/admin";
  }
  return tabOf(path) === "more" ? "/more" : "/library";
}

/**
 * What makes a step of its own: filters, sorting and tabs inside a screen do not, a folder, a
 * clip, a Person, a voice or a benchmark does.
 */
export function stepOf(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  const inner = ["folder", "clip", "case", "voice", "run"].map(
    (key) => params.get(key) ?? "",
  );
  return [pathname.replace(/^\/account\/.*/, "/account"), ...inner].join("|");
}
