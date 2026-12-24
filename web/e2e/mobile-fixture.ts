import { request, type Browser, type Page } from "@playwright/test";
import {
  adminApi,
  nameVoice,
  transcribeAndDiarize,
  uploadClip,
} from "./library-fixture";
import {
  ADMIN,
  createApprovedMember,
  createOperator,
  installAdministrator,
  sessionFor,
} from "./shell-fixture";

// Synthetic instance of the phone journeys, over the explorer's tree of the Go harness. The two
// phone engines run one after the other on the same instance: the second finds it installed.

export const CLIP = "synthetic-mobile.mp4";
export const PENDING = "pending-user";
export const PERSON = "Alix Synthétique";

export async function prepareMobileInstance(): Promise<{
  clipId: number;
  personId: number;
  workerId: string;
  runId: number;
}> {
  const guest = await request.newContext({
    baseURL: process.env.SNITCH_TEST_URL!,
  });
  const { initialized } = await (await guest.get("/api/setup")).json();
  await guest.dispose();
  if (!initialized) {
    await installAdministrator();
    await createApprovedMember();
    await createOperator();
    const visitor = await request.newContext({
      baseURL: process.env.SNITCH_TEST_URL!,
      extraHTTPHeaders: { Origin: process.env.SNITCH_TEST_URL! },
    });
    await visitor.post("/api/auth/register", {
      data: { username: PENDING, password: "synthetic-password-321" },
    });
    await visitor.dispose();
    const { api, put, post } = await adminApi();
    await put("/api/admin/video-root", {
      path: process.env.SNITCH_TEST_EXPLORER_ROOT,
    });
    for (const name of ["match.mp4", "other.mp4"])
      await post("/api/library/explorer/index", {
        path: `league/2026/${name}`,
      });
    await api.dispose();
    const [first] = await transcribeAndDiarize(
      await uploadClip(CLIP, "shared"),
    );
    await nameVoice(first, PERSON);
  }
  const { api } = await adminApi();
  const persons = await (await api.get("/api/persons")).json();
  const found = await (await api.get("/api/search?q=joue")).json();
  const workers = await (await api.get("/api/admin/workers")).json();
  const { runs } = await (await api.get("/api/admin/benchmarks/runs")).json();
  await api.dispose();
  return {
    clipId: found.items[0].clip_id,
    personId: persons.items[0].id,
    workerId: workers.items[0].id,
    runId: runs[0].id,
  };
}

export async function phone(browser: Browser, user = ADMIN) {
  const context = await browser.newContext({
    storageState: await sessionFor(user),
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  return { context, page };
}

export const tabs = (page: Page) =>
  page.getByRole("navigation", { name: "Main navigation" });
export const tab = (page: Page, name: string) =>
  tabs(page).getByRole("link", { name, exact: true });
export const back = (page: Page) =>
  page.getByRole("banner").getByRole("button", { name: "Back", exact: true });
export const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
// Never against innerWidth: Chrome on a phone widens it with the page that overflows.
export const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
