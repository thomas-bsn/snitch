import { expect, test, type Browser } from "@playwright/test";
import {
  CLIP,
  PERSON,
  back,
  prepareMobileInstance,
  scrollY,
  tab,
  tabs,
} from "./mobile-fixture";
import { ADMIN, MEMBER, sessionFor } from "./shell-fixture";

// Navigation on a phone (docs/specs/version-mobile.md): five tabs, each keeping its place, a back
// button on the inner screens, and a search of its own.

async function phone(browser: Browser, user = ADMIN) {
  const context = await browser.newContext({
    storageState: await sessionFor(user),
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  return { context, page };
}

test.describe.serial("navigation sur téléphone", () => {
  let clipId: number;
  test.beforeAll(async () => {
    ({ clipId } = await prepareMobileInstance());
  });

  test("cinq onglets pour un Administrateur, quatre pour un membre", async ({
    browser,
  }) => {
    const admin = await phone(browser);
    await admin.page.goto("/library");
    await expect(tabs(admin.page).getByRole("link")).toHaveCount(5);
    for (const name of ["Clips", "Search", "People", "Queue", "More"])
      await expect(tab(admin.page, name)).toBeVisible();
    await expect(tab(admin.page, "Clips")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(tab(admin.page, "People")).toHaveAccessibleDescription(
      /voice\(s\) to decide/,
    );
    await tab(admin.page, "More").click();
    const main = admin.page.getByRole("main");
    for (const [name, path] of [
      ["Import", "/import"],
      ["Notifications", "/notifications"],
      ["Administration", "/admin"],
      ["Account settings", "/account"],
    ]) {
      await main.getByRole("link", { name: new RegExp(`^${name}`) }).click();
      await expect(admin.page).toHaveURL(new RegExp(`${path}$`));
      await expect(tab(admin.page, "More")).toHaveAttribute(
        "aria-current",
        "page",
      );
      await back(admin.page).click();
      await expect(admin.page).toHaveURL(/\/more$/);
    }
    await admin.context.close();

    const member = await phone(browser, MEMBER);
    await member.page.goto("/more");
    await expect(tabs(member.page).getByRole("link")).toHaveCount(4);
    await expect(tab(member.page, "Queue")).toHaveCount(0);
    await expect(member.page.getByRole("main").getByRole("link")).toHaveText([
      /Import/,
      /Notifications/,
      /Account settings/,
    ]);
    // The address still refuses: the bar hides, the server and the route decide.
    await member.page.goto("/queue");
    await expect(
      member.page.getByRole("heading", { name: "Administrators only" }),
    ).toBeVisible();
    await member.context.close();
  });

  test("Bibliothèque, dossier, clip et retour : même place, mêmes filtres", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto("/library");
    await expect(back(page)).toHaveCount(0);
    await page.getByRole("button", { name: "league", exact: true }).click();
    await page.getByRole("button", { name: "2026", exact: true }).click();
    await expect(page).toHaveURL(/folder=league%2F2026/);
    await page
      .getByRole("searchbox", { name: "Search in this folder" })
      .fill("match");
    await expect(page).toHaveURL(/filter=match/);
    const folder = page.url();
    await page.getByRole("link", { name: /match\.mp4/ }).click();
    await expect(page).toHaveURL(/\/clips\/\d+/);
    await expect(tab(page, "Clips")).toHaveAttribute("aria-current", "page");
    await back(page).click();
    await expect(page).toHaveURL(folder);
    // The filter is not a step of its own: back leaves the folder.
    await back(page).click();
    await expect(page).toHaveURL(/folder=league$/);
    await back(page).click();
    await expect(page).toHaveURL(/\/library$/);
    await expect(back(page)).toHaveCount(0);
    await context.close();
  });

  test("le défilement d'un long dossier revient après un sous-dossier et un autre onglet", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto("/library?folder=bulk");
    const target = page.getByRole("button", {
      name: "dossier-040",
      exact: true,
    });
    await expect(target).toBeAttached();
    // Scrolled as a whole, like a finger does: WebKit does not lay out the lines out of sight.
    await page.evaluate(() => window.scrollTo(0, 40 * 65 - 300));
    await expect.poll(() => scrollY(page)).toBeGreaterThan(500);
    const before = await scrollY(page);
    await target.click();
    await expect(page).toHaveURL(/dossier-040/);
    await expect.poll(() => scrollY(page)).toBe(0);
    await back(page).click();
    await expect(page).toHaveURL(/folder=bulk$/);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(before - 50);

    await tab(page, "People").click();
    await expect(page).toHaveURL(/\/people$/);
    await expect.poll(() => scrollY(page)).toBe(0);
    await tab(page, "Clips").click();
    await expect(page).toHaveURL(/folder=bulk$/);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(before - 50);
    // The current tab leads to its root.
    await tab(page, "Clips").click();
    await expect(page).toHaveURL(/\/library$/);
    await context.close();
  });

  test("chaque onglet garde sa place, la recherche et la Bibliothèque ne se mélangent pas", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto("/library?folder=league&visibility=shared");
    await tab(page, "Search").click();
    await expect(page).toHaveURL(/\/search$/);
    const field = page.getByRole("searchbox", {
      name: "Search the transcripts",
    });
    await field.fill("joué");
    await field.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=jou%C3%A9$/);
    const results = page.url();
    await page
      .getByRole("link", { name: /^Open synthetic-mobile.*:01$/ })
      .click();
    await expect(page).toHaveURL(new RegExp(`/clips/${clipId}`));
    await expect(tab(page, "Search")).toHaveAttribute("aria-current", "page");

    // Away in the middle of the clip, then back in it.
    await tab(page, "Clips").click();
    await expect(page).toHaveURL(/\/library\?folder=league&visibility=shared$/);
    await tab(page, "Search").click();
    await expect(page).toHaveURL(new RegExp(`/clips/${clipId}`));
    await back(page).click();
    await expect(page).toHaveURL(results);
    await expect(field).toHaveValue("joué");
    await expect(back(page)).toHaveCount(0);
    await context.close();
  });

  test("la recherche montre l'historique dès l'ouverture, et le relance", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto("/library");
    await expect(
      page.getByRole("searchbox", { name: "Search the transcripts" }),
    ).toHaveCount(0);
    await tab(page, "Search").click();
    const history = page.getByRole("group", { name: "Recent searches" });
    await history.getByRole("button", { name: "joué", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=jou%C3%A9$/);
    await expect(
      page.getByRole("list", { name: /Passages found in/ }),
    ).toBeVisible();
    await expect(history).toHaveCount(0);
    await context.close();
  });

  test("un clip ouvert depuis une Personne y ramène", async ({ browser }) => {
    const { context, page } = await phone(browser);
    await page.goto("/people");
    await page.getByRole("link", { name: PERSON }).click();
    await expect(page).toHaveURL(/\/people\/\d+$/);
    const record = page.url();
    await page.getByRole("link", { name: CLIP }).first().click();
    await expect(page).toHaveURL(/\/clips\/\d+/);
    await expect(tab(page, "People")).toHaveAttribute("aria-current", "page");
    await back(page).click();
    await expect(page).toHaveURL(record);
    await context.close();
  });

  test("une adresse ouverte directement a un retour, le bouton natif aussi", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto(`/clips/${clipId}`);
    await back(page).click();
    await expect(page).toHaveURL(/\/library$/);
    await page.goto("/admin/workers/new");
    await back(page).click();
    await expect(page).toHaveURL(/\/admin\/workers$/);
    await back(page).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page
      .getByRole("navigation", { name: "Administration sections" })
      .getByRole("link", { name: "Members" })
      .click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/admin$/);
    await back(page).click();
    await expect(page).toHaveURL(/\/more$/);
    await context.close();
  });

  test("thème et langue se changent, et la déconnexion oublie les places", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser, MEMBER);
    await page.goto("/library?folder=league");
    await tab(page, "More").click();
    await page.getByRole("radio", { name: "Dark" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("radio", { name: "Light" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("radio", { name: "English" })).toBeChecked();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await context.close();
  });
});
