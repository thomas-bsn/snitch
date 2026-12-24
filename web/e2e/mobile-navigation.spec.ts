import { expect, test, type Route } from "@playwright/test";
import {
  CLIP,
  PERSON,
  back,
  phone,
  prepareMobileInstance,
  scrollY,
  tab,
  tabs,
} from "./mobile-fixture";
import { MEMBER } from "./shell-fixture";

// Navigation on a phone (docs/specs/version-mobile.md): five tabs, each keeping its place, a back
// button on the inner screens, and a search of its own.

test.describe.serial("navigation sur téléphone", () => {
  let clipId: number;
  let runId: number;
  test.beforeAll(async () => {
    ({ clipId, runId } = await prepareMobileInstance());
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
    // At its root already, it only goes back to the top: no step is added.
    await page.setViewportSize({ width: 390, height: 300 });
    await page.evaluate(() => window.scrollTo(0, 100));
    const steps = await page.evaluate(() => history.length);
    await tab(page, "Clips").click();
    await expect.poll(() => scrollY(page)).toBe(0);
    expect(await page.evaluate(() => history.length)).toBe(steps);
    await context.close();
  });

  test("le focus passe au nouvel écran quand un dossier s'ouvre", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    // Slow enough for the old list to be still there when the address changes.
    await page.route("**/api/library/explorer?*", async (route) => {
      await new Promise((done) => setTimeout(done, 400));
      await route.continue();
    });
    await page.goto("/library");
    const folder = page.getByRole("button", { name: "league", exact: true });
    await folder.focus();
    await folder.press("Enter");
    await expect(
      page.getByRole("button", { name: "2026", exact: true }),
    ).toBeVisible();
    await expect(page.locator("#main")).toBeFocused();
    await context.close();
  });

  test("le détail d'un benchmark revient à la liste des résultats, à sa place", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.setViewportSize({ width: 390, height: 400 });
    await page.goto("/admin/benchmark/results");
    const open = page.locator(`main a[href$="?run=${runId}"]`).last();
    await open.scrollIntoViewIfNeeded();
    const before = await scrollY(page);
    expect(before).toBeGreaterThan(100);
    await open.click();
    await expect(page).toHaveURL(new RegExp(`run=${runId}$`));
    await expect.poll(() => scrollY(page)).toBe(0);
    await back(page).click();
    await expect(page).toHaveURL(/\/benchmark\/results$/);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(before - 50);
    // Opened directly, it has the same way back.
    await page.goto(`/admin/benchmark/results?run=${runId}`);
    await back(page).click();
    await expect(page).toHaveURL(/\/benchmark\/results$/);
    await context.close();
  });

  test("« Vidéo suivante » n'empile pas d'étapes", async ({ browser }) => {
    const { context, page } = await phone(browser);
    // One clip with nothing left to settle, and another one after it.
    await page.route("**/api/clips/*/voice", async (route) => {
      const response = await route.fetch();
      const voice = await response.json();
      for (const speaker of voice.speakers ?? [])
        speaker.disposition = "random";
      await route.fulfill({ response, json: voice });
    });
    await page.route("**/api/people/to-process?*", async (route) => {
      const response = await route.fetch();
      const list = await response.json();
      list.items.push({ ...list.items[0], clip_id: 424242 });
      await route.fulfill({ response, json: list });
    });
    await page.goto("/people/verification");
    await page
      .getByRole("link", { name: /^Process / })
      .first()
      .click();
    await expect(page).toHaveURL(new RegExp(`clip=${clipId}$`));
    await page.getByRole("button", { name: "Next video" }).click();
    await expect(page).toHaveURL(/clip=424242$/);
    // The address changes before the screen: wait for this clip, that does not exist.
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await back(page).click();
    await expect(page).toHaveURL(/\/people\/verification$/);
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await context.close();
  });

  test("une adresse d'administration inconnue le dit", async ({ browser }) => {
    const { context, page } = await phone(browser);
    await page.goto("/admin/nowhere");
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Administration sections" }),
    ).toBeHidden();
    await back(page).click();
    await expect(page).toHaveURL(/\/admin$/);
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

    // Nothing to search: the history stays. On a wider window it folds like everywhere else.
    await page.goto("/search");
    await expect(history).toBeVisible();
    await page
      .getByRole("searchbox", { name: "Search the transcripts" })
      .press("Enter");
    await expect(history).toBeVisible();
    await page
      .getByRole("searchbox", { name: "Search the transcripts" })
      .blur();
    await page.setViewportSize({ width: 1280, height: 800 });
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

  test("la transcription ne bouge pas quand l'état de l'analyse arrive", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/api\/admin\/clips\/\d+\/analysis/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/search?q=joué");
    await page
      .getByRole("link", { name: /^Open synthetic-mobile.*:01$/ })
      .click();
    const tabs = page.getByRole("tab", { name: /^Transcript/ });
    await expect(tabs).toBeVisible();
    // The synthetic file has no picture: its message takes a line of its own.
    await expect(
      page.getByText("The video cannot be played here."),
    ).toBeVisible();
    // Measured in the page: a tap aimed at a line must land on it, whatever comes meanwhile.
    const top = () =>
      tabs.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
    const before = await top();
    release();
    await expect(
      page.getByRole("button", { name: /^Clip analysis/ }),
    ).toBeVisible();
    expect(await top()).toBe(before);
    await context.close();
  });

  test("une coupure ne perd ni la correction en cours ni la place d'un onglet", async ({
    browser,
    browserName,
  }) => {
    // Each engine writes its own: a text already saved would not be a correction.
    const text = `Bien joué, relu pendant une coupure (${browserName})`;
    const { context, page } = await phone(browser);
    await page.goto("/library?folder=league");
    await tab(page, "Search").click();
    const field = page.getByRole("searchbox", {
      name: "Search the transcripts",
    });
    await field.fill("joué");
    await field.press("Enter");
    await page
      .getByRole("link", { name: /^Open synthetic-mobile.*:01$/ })
      .click();
    const segment = page
      .getByRole("list", { name: "Transcript segments" })
      .getByRole("listitem")
      .first();
    // The synthetic file has no picture: its message moves the lines when it comes.
    await expect(
      page.getByText("The video cannot be played here."),
    ).toBeVisible();
    await segment.getByRole("button", { name: "Edit text" }).click();
    const draft = segment.getByLabel("Segment text");
    await draft.fill(text);

    const cut = (route: Route) => route.abort();
    await page.route("**/api/**", cut);
    await segment.getByRole("button", { name: "Save text" }).click();
    const notice = page.getByRole("region", { name: "Can't reach Snitch" });
    await expect(notice).toBeVisible();
    // The save says that it failed, and the text is still there to be sent again.
    await expect(segment.getByRole("alert")).toBeVisible();
    await expect(draft).toHaveValue(text);
    await notice.getByRole("button", { name: "Try again" }).click();
    await expect(notice).toBeVisible();
    await expect(draft).toBeVisible();

    await page.unroute("**/api/**", cut);
    await notice.getByRole("button", { name: "Try again" }).click();
    await expect(notice).toHaveCount(0);
    await expect(draft).toHaveValue(text);
    await segment.getByRole("button", { name: "Save text" }).click();
    await expect(draft).toHaveCount(0);
    await expect(segment).toContainText(text);
    await tab(page, "Clips").click();
    await expect(page).toHaveURL(/\/library\?folder=league$/);
    await context.close();
  });

  test("thème et langue se changent, et la déconnexion oublie les places", async ({
    browser,
  }) => {
    // A session of its own: signing out would close the one the other journeys share.
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    const signIn = async () => {
      await page.getByLabel("Username").fill(MEMBER.username);
      await page.getByLabel("Password", { exact: true }).fill(MEMBER.password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
    };
    await page.goto("/login");
    await signIn();
    await expect(tabs(page)).toBeVisible();
    await page.goto("/library?folder=league");
    await tab(page, "More").click();
    await page.getByRole("radio", { name: "Dark" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("radio", { name: "Light" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("radio", { name: "English" })).toBeChecked();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await signIn();
    await expect(tabs(page)).toBeVisible();
    await tab(page, "Search").click();
    await tab(page, "Clips").click();
    await expect(page).toHaveURL(/\/library$/);
    await context.close();
  });
});
