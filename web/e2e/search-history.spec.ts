import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from "@playwright/test";
import {
  ADMIN,
  MEMBER,
  createApprovedMember,
  installAdministrator,
  sessionFor,
  setAccountLanguage,
} from "./shell-fixture";

// Journeys of the search history (#278), under the field of the header: the last five
// transcript searches of the signed-in account, reused or removed one by one. The library
// is empty: only what is submitted, kept and shown matters here.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .analyze();
  expect(
    violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    ),
  ).toEqual([]);
}

async function open(
  browser: Browser,
  user = ADMIN,
  options: BrowserContextOptions = {},
) {
  const context = await browser.newContext({
    storageState: await sessionFor(user),
    ...options,
  });
  const page = await context.newPage();
  // Every call to the search endpoint, to prove which gestures search.
  const searches: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/search")
      searches.push(url.searchParams.get("q") ?? "");
  });
  return { context, page, searches };
}

const field = (page: Page) =>
  page.getByRole("searchbox", { name: "Search the transcripts" });
const history = (page: Page) =>
  page.getByRole("group", { name: "Recent searches" });
const entries = (page: Page) => history(page).getByRole("listitem");
const remove = (page: Page, query: string) =>
  history(page).getByRole("button", {
    name: `Remove “${query}” from recent searches`,
  });

/** Submits a search and waits until the account has kept it. */
async function search(page: Page, query: string) {
  const kept = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/account/searches") &&
      response.request().method() === "POST",
  );
  await field(page).fill(query);
  await field(page).press("Enter");
  expect((await kept).status()).toBe(200);
}

test.describe.serial("historique des recherches", () => {
  test.beforeAll(async () => {
    await installAdministrator();
    await createApprovedMember();
  });

  test("les cinq dernières recherches distinctes, conservées après rechargement", async ({
    browser,
  }) => {
    const { context, page } = await open(browser);
    await page.goto("/library");
    // Nothing kept yet: the field opens nothing.
    const loaded = page.waitForResponse("**/api/account/searches");
    await field(page).focus();
    await loaded;
    await expect(history(page)).toHaveCount(0);

    for (const query of ["one", "two", "three", "four", "five", "six"])
      await search(page, query);
    await search(page, "  THREE ");
    // An empty search is not a search.
    await field(page).fill("   ");
    await field(page).press("Enter");
    await expect(page).toHaveURL(/\/search$/);

    await page.goto("/search?q=typed-in-the-address&page=2");
    await page.reload();
    await page.goBack();
    await page.goto("/library");
    await field(page).focus();
    await expect(entries(page)).toHaveText([
      "THREE",
      "six",
      "five",
      "four",
      "two",
    ]);
    await context.close();
  });

  test("au clavier : flèches, Entrée pour réutiliser, Échap pour fermer", async ({
    browser,
  }) => {
    const { context, page, searches } = await open(browser);
    await page.goto("/library");
    await page
      .getByRole("searchbox", { name: "Search in this folder" })
      .fill("clip");
    await expect(page).toHaveURL(/filter=clip/);
    await field(page).focus();
    await expect(entries(page)).toHaveCount(5);

    await page.keyboard.press("Escape");
    await expect(history(page)).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(entries(page)).toHaveCount(5);
    await page.keyboard.press("ArrowDown");
    await expect(
      history(page).getByRole("button", { name: "THREE", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    const five = history(page).getByRole("button", {
      name: "five",
      exact: true,
    });
    await expect(five).toBeFocused();
    expect(searches).toEqual([]);

    await page.keyboard.press("Enter");
    // The transcripts are searched; the Library name filter is left as it was.
    await expect(page).toHaveURL(/\/search\?filter=clip&q=five$/);
    await expect(field(page)).toHaveValue("five");
    await expect(field(page)).toBeFocused();
    await expect(history(page)).toHaveCount(0);
    await expect.poll(() => new Set(searches)).toEqual(new Set(["five"]));

    await page.keyboard.press("ArrowDown");
    await expect(entries(page).first()).toHaveText("five");
    await expect(entries(page)).toHaveCount(5);
    await context.close();
  });

  test("retirer une recherche ne lance ni recherche ni navigation", async ({
    browser,
  }) => {
    const { context, page, searches } = await open(browser);
    await page.goto("/library");
    await field(page).focus();
    await remove(page, "THREE").click();
    await expect(entries(page)).toHaveText(["five", "six", "four", "two"]);

    // By keyboard, the focus goes to the next removal, so several can follow.
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Tab");
    await expect(remove(page, "five")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(remove(page, "six")).toBeFocused();
    await expect(entries(page)).toHaveText(["six", "four", "two"]);

    await page.reload();
    await field(page).focus();
    await expect(entries(page)).toHaveText(["six", "four", "two"]);
    await expect(page).toHaveURL(/\/library$/);
    expect(searches).toEqual([]);
    await context.close();
  });

  test("chaque compte ne voit que ses recherches, même dans le même navigateur", async ({
    browser,
  }) => {
    const { context, page } = await open(browser);
    await page.goto("/library");
    await field(page).focus();
    await expect(entries(page)).toHaveCount(3);

    // The session changes under the open page, as after a sign-in in another tab.
    await context.clearCookies();
    await context.addCookies((await sessionFor(MEMBER)).cookies);
    await page.getByRole("main").focus();
    await expect(history(page)).toHaveCount(0);
    const loaded = page.waitForResponse("**/api/account/searches");
    await field(page).focus();
    expect(await (await loaded).json()).toEqual({ items: [] });
    await expect(history(page)).toHaveCount(0);

    await page.goto("/library");
    await search(page, "member words");
    await context.close();

    const admin = await open(browser);
    await admin.page.goto("/library");
    await field(admin.page).focus();
    await expect(entries(admin.page)).toHaveText(["six", "four", "two"]);
    await admin.context.close();
  });

  test("une panne de l'historique n'empêche jamais de chercher", async ({
    browser,
  }) => {
    const { context, page } = await open(browser);
    await page.goto("/library");
    await field(page).focus();
    await expect(entries(page)).toHaveCount(3);
    await page.route("**/api/account/searches**", (route) => route.abort());
    await remove(page, "six").click();
    await expect(history(page).getByRole("alert")).toBeVisible();
    await expect(entries(page)).toHaveCount(3);

    await field(page).fill("grenade");
    await field(page).press("Enter");
    await expect(page).toHaveURL(/\/search\?q=grenade$/);
    await expect(
      page.getByRole("heading", { name: "Nothing found" }),
    ).toBeVisible();
    await context.close();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`téléphone de 320 px et accessibilité, thème ${theme}`, async ({
      browser,
    }) => {
      const { context, page } = await open(browser, ADMIN, {
        viewport: { width: 320, height: 640 },
      });
      await context.addInitScript((value) => {
        localStorage.setItem("snitch-ui-theme", value);
      }, theme);
      // On a phone the search has its own screen, and the history is there on arrival.
      await page.goto("/search");
      await search(page, `${theme} ${"very long words ".repeat(10)}`);
      await page.goto("/search");
      await expect(entries(page).first()).toContainText(theme);
      for (const button of await history(page).getByRole("button").all()) {
        const box = (await button.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
      }
      await expectNoViolations(page);
      await history(page)
        .getByRole("button", { name: "Clear history" })
        .click();
      await expectNoViolations(page);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await context.close();
    });
  }

  test("en français à 320 px", async ({ browser }) => {
    await setAccountLanguage(ADMIN, "fr");
    const { context, page } = await open(browser, ADMIN, {
      viewport: { width: 320, height: 640 },
    });
    await page.goto("/search");
    await expect(
      page.getByRole("searchbox", {
        name: "Rechercher dans les transcriptions",
      }),
    ).toBeVisible();
    const list = page.getByRole("group", { name: "Recherches récentes" });
    await expect(
      list.getByRole("button", {
        name: "Retirer « six » des recherches récentes",
      }),
    ).toBeVisible();
    await list.getByRole("button", { name: "Vider l’historique" }).click();
    for (const name of ["Annuler", "Vider"]) {
      const box = (await list
        .getByRole("button", { name, exact: true })
        .boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
    await expectNoViolations(page);
    await context.close();
    await setAccountLanguage(ADMIN, "en");
  });

  test("vider l'historique demande une confirmation", async ({ browser }) => {
    const { context, page, searches } = await open(browser);
    await page.goto("/library");
    await field(page).focus();
    await expect(entries(page)).toHaveCount(5);
    await history(page).getByRole("button", { name: "Clear history" }).click();
    const cancel = history(page).getByRole("button", { name: "Cancel" });
    await expect(cancel).toBeFocused();
    await cancel.click();
    await expect(entries(page)).toHaveCount(5);
    await history(page).getByRole("button", { name: "Clear history" }).click();
    await history(page)
      .getByRole("button", { name: "Clear", exact: true })
      .click();
    await expect(history(page)).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    await page.reload();
    const loaded = page.waitForResponse("**/api/account/searches");
    await field(page).focus();
    expect(await (await loaded).json()).toEqual({ items: [] });
    await expect(history(page)).toHaveCount(0);
    expect(searches).toEqual([]);
    await context.close();
  });
});
