import AxeBuilder from "@axe-core/playwright";
import { expect, request, test, type Page } from "@playwright/test";
import {
  ADMIN,
  approveSignUp,
  installAdministrator,
  sessionFor,
} from "./shell-fixture";

// The side menu of the administration: every mounted screen in its group, the screen picker that
// replaces the menu on a narrow window, and the attention dot fed by the live notifications.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const GROUPS: Record<string, [label: string, path: string][]> = {
  Machines: [
    ["Workers", "/admin/workers"],
    ["Updates", "/admin/worker-updates"],
  ],
  Analysis: [
    ["Transcription", "/admin/transcription"],
    ["Vocabulary", "/admin/transcription/vocabulary"],
    ["Voices", "/admin/voice"],
    ["Benchmark", "/admin/benchmark"],
    ["Benchmark results", "/admin/benchmark/results"],
    ["Semantic search", "/admin/semantic"],
  ],
  Library: [
    ["Folders and Root", "/admin/folders"],
    ["Dates and time zone", "/admin/metadata"],
  ],
  "Access and outputs": [
    ["Members", "/admin/users"],
    ["Sign-ups", "/admin/users/signups"],
    ["Account and person links", "/admin/users/person-links"],
    ["Discord notifications", "/admin/notifications"],
    ["Exports", "/admin/exports"],
  ],
};
const SCREENS = Object.values(GROUPS).flat();

const menu = (page: Page) =>
  page.getByRole("navigation", { name: "Administration sections" });

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe.serial("navigation de l'administration", () => {
  test.beforeAll(async () => {
    await installAdministrator();
  });

  test("le menu latéral range chaque écran dans son groupe et suit l'adresse", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: await sessionFor(ADMIN),
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/workers$/);
    for (const [group, screens] of Object.entries(GROUPS)) {
      await expect(
        menu(page).getByRole("list", { name: group }).getByRole("link"),
      ).toHaveText(screens.map(([label]) => label));
    }
    await expect(menu(page).getByRole("link")).toHaveCount(SCREENS.length);
    // The picker of narrow windows is not offered next to the menu.
    await expect(menu(page).getByRole("button")).toHaveCount(0);

    for (const [label, path] of SCREENS) {
      await menu(page).getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      const current = menu(page).locator('[aria-current="page"]');
      await expect(current).toHaveText([label]);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Administration",
      );
      // The screen is titled like its entry; the Analysis group follows with its own lot.
      if (!GROUPS.Analysis.some(([, analysis]) => analysis === path))
        await expect(
          page.getByRole("heading", { level: 2, name: label, exact: true }),
        ).toBeVisible();
    }

    // The page of a machine and its creation belong to Workers; the address alone is enough.
    for (const path of ["/admin/workers/new", "/admin/workers/unknown"]) {
      await page.goto(path);
      await expect(menu(page).locator('[aria-current="page"]')).toHaveText([
        "Workers",
      ]);
    }
    await page.goto("/admin/semantic");
    await expect(page).toHaveTitle("Semantic search · Snitch");
    await expectNoViolations(page);
    await context.close();
  });

  test("sous la largeur lg, un sélecteur d'écran au clavier remplace le menu", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: await sessionFor(ADMIN),
      viewport: { width: 320, height: 700 },
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto("/admin/workers");
    const picker = menu(page).getByRole("button", { name: "Workers" });
    await expect(picker).toHaveAttribute("aria-expanded", "false");
    await expect(menu(page).getByRole("link")).toHaveCount(0);
    expect((await picker.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await picker.focus();
    await page.keyboard.press("Enter");
    await expect(picker).toHaveAttribute("aria-expanded", "true");
    await expect(menu(page).getByRole("link")).toHaveCount(SCREENS.length);
    for (const link of await menu(page).getByRole("link").all())
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await expectNoViolations(page);

    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(picker).toHaveAttribute("aria-expanded", "false");
    await expect(picker).toBeFocused();

    await page.keyboard.press("Enter");
    await menu(page).getByRole("link", { name: "Exports" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/admin\/exports$/);
    const moved = menu(page).getByRole("button", { name: "Exports" });
    await expect(moved).toHaveAttribute("aria-expanded", "false");
    // The focus is not lost with the closed list.
    await expect(moved).toBeFocused();
    await context.close();
  });

  test("une inscription en attente pose un repère accessible, qui part une fois traitée", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: await sessionFor(ADMIN),
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/admin/workers");
    const flagged = menu(page).getByRole("link", { name: /Needs attention/ });
    await expect(menu(page).getByRole("link").first()).toBeVisible();
    await expect(flagged).toHaveCount(0);

    const newcomer = {
      username: "synthetic-newcomer",
      password: "synthetic-password-789",
    };
    const origin = process.env.SNITCH_TEST_URL!;
    const guest = await request.newContext({
      baseURL: origin,
      extraHTTPHeaders: { Origin: origin },
    });
    expect(
      (await guest.post("/api/auth/register", { data: newcomer })).status(),
    ).toBe(201);
    await guest.dispose();
    // Live, without reloading: the bell already follows this state.
    await expect(flagged).toHaveCount(1, { timeout: 15_000 });
    await expect(flagged).toContainText("Sign-ups");
    await expectNoViolations(page);

    await approveSignUp(newcomer);
    await expect(flagged).toHaveCount(0, { timeout: 15_000 });
    await context.close();
  });
});
