import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  CLIP,
  PENDING,
  overflow,
  phone,
  prepareMobileInstance,
  scrollY,
  tab,
} from "./mobile-fixture";
import { OPERATOR } from "./shell-fixture";

// Every screen at phone size (docs/specs/version-mobile.md): nothing wider than the window, fields
// iOS does not zoom on, targets a finger reaches, text at 200 %, both themes, and what is particular to a
// phone on the clip page.

const SIZES = [
  { width: 320, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 844, height: 390 },
];

const signedOut = ["/login", "/register"];
type Instance = Awaited<ReturnType<typeof prepareMobileInstance>>;
const adminScreens = ({ workerId, runId }: Instance) => [
  "/queue",
  "/queue?tab=errors",
  "/queue?tab=history",
  "/admin",
  "/admin/workers",
  `/admin/workers/${workerId}`,
  "/admin/workers/new",
  "/admin/worker-updates",
  "/admin/transcription",
  "/admin/transcription/vocabulary",
  "/admin/voice",
  "/admin/benchmark",
  "/admin/benchmark/results",
  `/admin/benchmark/results?run=${runId}`,
  "/admin/semantic",
  "/admin/folders",
  "/admin/metadata",
  "/admin/users",
  "/admin/users/signups",
  "/admin/users/person-links",
  "/admin/notifications",
  "/admin/exports",
  "/admin/nowhere",
];
const screens = (instance: Instance) => [
  "/library",
  "/library?view=icons",
  "/library?folder=league%2F2026&state=analyzed",
  "/search",
  "/search?q=jou%C3%A9",
  "/search?q=introuvable",
  `/clips/${instance.clipId}`,
  "/clips/999999",
  "/people",
  `/people/${instance.personId}`,
  "/people/verification",
  `/people/verification?clip=${instance.clipId}`,
  "/people/groups",
  "/more",
  "/import",
  "/notifications",
  "/account",
  "/account/voice",
  ...adminScreens(instance),
  "/setup",
  "/nowhere",
];

/** What proves that a screen is swept with its data, not empty. */
const CONTENT: [RegExp, RegExp][] = [
  [/^\/admin\/workers$/, /fixture|synthetic/i],
  [/^\/admin\/benchmark$/, /Corpus de démonstration/],
  [/^\/admin\/benchmark\/results$/, /Corpus de démonstration/],
  [/results\?run=/, /seed-/],
  [/signups$/, new RegExp(PENDING)],
];

/** The screen, its content arrived. */
async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(page.locator("h1").first()).toBeAttached();
  await expect(page.getByText(/^Loading/)).toHaveCount(0);
  const [, content] = CONTENT.find(([at]) => at.test(address)) ?? [];
  if (content) await expect(page.getByRole("main")).toContainText(content);
}

/** The elements that go past the right edge, to find the culprit from the failure. */
const culprits = (page: Page) =>
  page.evaluate(() => {
    const past = (e: Element) =>
      e.getBoundingClientRect().right > document.documentElement.clientWidth;
    return [...document.querySelectorAll("body *")]
      .filter((e) => past(e) && !e.closest(".overflow-x-auto"))
      .filter((e) => ![...e.children].some(past))
      .slice(0, 3)
      .map((e) => `${e.tagName} ${e.textContent?.trim().slice(0, 40)}`)
      .join(", ");
  });

/** What a finger or iOS would stumble on in the screen shown. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const name = (e: Element) =>
      `${e.tagName} ${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 30)}`;
    for (const e of document.querySelectorAll<HTMLElement>(
      "button, a, input, select, textarea, summary, [role=tab], [role=menuitem]",
    )) {
      if (e.closest(".sr-only, [aria-hidden=true], [inert]")) continue;
      const field = e.matches(
        "textarea, select, input:not([type=checkbox], [type=radio], [type=range], [type=file])",
      );
      // A box is reached through its label, a badge through the area drawn around it.
      const target = e.matches("[type=checkbox], [type=radio]")
        ? (e.closest("label") ?? e)
        : e;
      const box = target.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      const area = Math.max(
        ...["::before", "::after"].map((part) => {
          const around = getComputedStyle(target, part);
          return around.position === "absolute" ? parseFloat(around.height) : 0;
        }),
      );
      // A link inside a sentence has the height of its line.
      const inline =
        e.tagName === "A" && getComputedStyle(e).display === "inline";
      if (field && parseFloat(getComputedStyle(e).fontSize) < 16)
        found.push(`text under 16px: ${name(e)}`);
      if (!inline && Math.max(box.height, area) < 43.5)
        found.push(`${Math.round(box.height)}px high: ${name(e)}`);
    }
    return found;
  });

/** What would still move although the person asked for no movement. */
const moving = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("body, body *")]
      .filter((e) => e.getClientRects().length > 0)
      .filter((e) => {
        const style = getComputedStyle(e);
        return (
          style.scrollBehavior === "smooth" ||
          style.animationName !== "none" ||
          (/all|transform|translate|rotate|scale/.test(
            style.transitionProperty,
          ) &&
            /[1-9]/.test(style.transitionDuration))
        );
      })
      .map((e) => `moves: ${e.tagName} ${e.getAttribute("class")}`),
  );

test.describe("écrans sur téléphone", () => {
  let instance: Instance;
  let clipId: number;
  test.beforeAll(async () => {
    instance = await prepareMobileInstance();
    ({ clipId } = instance);
  });

  test("aucun écran ne déborde, à chaque taille et avec le texte à 200 %", async ({
    browser,
  }) => {
    test.setTimeout(240_000);
    const { context, page } = await phone(browser);
    const guest = await browser.newContext({ reducedMotion: "reduce" });
    const problems: string[] = [];
    const visit = async (on: Page, address: string) => {
      await on.setViewportSize(SIZES[0]);
      await open(on, address);
      for (const size of SIZES) {
        await on.setViewportSize(size);
        const wide = await overflow(on);
        if (wide > 0)
          problems.push(
            `${address} at ${size.width}: ${wide}px too wide (${await culprits(on)})`,
          );
      }
      await on.setViewportSize(SIZES[1]);
      for (const fault of [...(await faults(on)), ...(await moving(on))])
        problems.push(`${address}: ${fault}`);
      await on.setViewportSize(SIZES[0]);
      // The fonts of another system can be wider than those of this one.
      await on.evaluate(() => {
        document.documentElement.style.fontFamily = "Courier New, monospace";
      });
      const spaced = await overflow(on);
      if (spaced > 0)
        problems.push(
          `${address} with wider text: ${spaced}px too wide (${await culprits(on)})`,
        );
      await on.evaluate(() => {
        document.documentElement.style.fontFamily = "";
        document.documentElement.style.fontSize = "200%";
      });
      const wide = await overflow(on);
      if (wide > 0)
        problems.push(
          `${address} with text at 200 %: ${wide}px too wide (${await culprits(on)})`,
        );
    };
    for (const address of screens(instance)) await visit(page, address);
    const out = await guest.newPage();
    for (const address of signedOut) await visit(out, address);
    expect(problems).toEqual([]);
    await guest.close();
    await context.close();
  });

  test("un Administrateur qui n'est pas Super-administrateur a les mêmes garanties", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const { context, page } = await phone(browser, OPERATOR);
    const problems: string[] = [];
    await page.setViewportSize(SIZES[0]);
    for (const address of adminScreens(instance)) {
      await open(page, address);
      await expect(
        page.getByRole("heading", { name: "Administrators only" }),
      ).toHaveCount(0);
      const wide = await overflow(page);
      if (wide > 0)
        problems.push(
          `${address}: ${wide}px too wide (${await culprits(page)})`,
        );
      for (const fault of await faults(page))
        problems.push(`${address}: ${fault}`);
    }
    expect(problems).toEqual([]);
    await context.close();
  });

  for (const theme of ["light", "dark"]) {
    test(`aucune violation d'accessibilité, thème ${theme}`, async ({
      browser,
    }) => {
      test.setTimeout(240_000);
      const { context, page } = await phone(browser);
      const guest = await browser.newContext({ reducedMotion: "reduce" });
      for (const c of [context, guest])
        await c.addInitScript(
          (value) => localStorage.setItem("snitch-ui-theme", value),
          theme,
        );
      const problems: string[] = [];
      const check = async (on: Page, address: string) => {
        await open(on, address);
        await expect(on.locator("html")).toHaveAttribute("data-theme", theme);
        const { violations } = await new AxeBuilder({ page: on })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        for (const v of violations)
          problems.push(
            `${address}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
          );
      };
      for (const address of screens(instance)) await check(page, address);
      const out = await guest.newPage();
      for (const address of signedOut) await check(out, address);
      expect(problems).toEqual([]);
      await guest.close();
      await context.close();
    });
  }

  test("la Bibliothèque est une liste, avec le menu de chaque élément", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto("/library");
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(page.getByRole("tree")).toHaveCount(0);
    const row = page.getByRole("listitem").filter({ hasText: CLIP });
    await expect(
      row.getByRole("link", { name: `Open the clip ${CLIP}` }),
    ).toBeVisible();
    await row.getByRole("button").click();
    await expect(
      page.getByRole("menuitem", { name: "Properties" }),
    ).toBeVisible();
    expect(await faults(page)).toEqual([]);
    await page.getByRole("menuitem", { name: "Properties" }).click();
    await expect(page.getByRole("dialog")).toContainText(CLIP);
    expect(await faults(page)).toEqual([]);
    await context.close();
  });

  test("la vidéo reste en vue et la transcription la suit pendant la lecture", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    // A long transcript, from the short one of the fixture.
    await page.route(`**/api/clips/${clipId}`, async (route) => {
      const response = await route.fetch();
      const clip = await response.json();
      const [first] = clip.transcription.segments;
      clip.transcription.segments = Array.from({ length: 60 }, (_, i) => ({
        ...first,
        id: i + 1,
        start: i * 2,
        end: i * 2 + 2,
        text: `Phrase numéro ${i}`,
      }));
      await route.fulfill({ response, json: clip });
    });
    await page.goto(`/clips/${clipId}`);
    const line = page.getByText("Phrase numéro 40", { exact: true });
    await expect(line).toBeAttached();
    const video = page.locator("video");
    await expect(video).toHaveAttribute("playsinline", "");

    // The synthetic file is a few seconds long: the player is told where it is.
    const playAt = (seconds: number) =>
      video.evaluate((element, time) => {
        Object.defineProperty(element, "paused", {
          configurable: true,
          get: () => false,
        });
        Object.defineProperty(element, "currentTime", {
          configurable: true,
          get: () => time,
          set: () => undefined,
        });
        element.dispatchEvent(new Event("timeupdate"));
      }, seconds);
    const said = (i: number) =>
      page.getByText(`Phrase numéro ${i}`, { exact: true });
    const follow = page.getByRole("button", { name: "Follow the playback" });
    // The top of the page is being read, the transcript is not: nothing moves by itself.
    await page.setViewportSize({ width: 390, height: 500 });
    await playAt(81);
    await expect(follow).toBeVisible();
    expect(await scrollY(page)).toBe(0);
    await follow.click();
    await expect(line).toBeInViewport();
    await expect(follow).toHaveCount(0);
    await expect(video).toBeInViewport({ ratio: 0.9 });
    await playAt(91);
    await expect(said(45)).toBeInViewport();
    // Below the video, not under it.
    const above = (await video.boundingBox())!;
    expect((await said(45).boundingBox())!.y).toBeGreaterThanOrEqual(
      above.y + above.height,
    );

    // Back to the metadata: the text stays away, for as long as it takes.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(follow).toBeVisible();
    await page.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 60_000;
    });
    await playAt(101);
    expect(await scrollY(page)).toBe(0);

    // Asked for, it follows again.
    await follow.click();
    await expect(said(50)).toBeInViewport();
    await playAt(105);
    await expect(said(52)).toBeInViewport();
    await context.close();
  });

  test("le volume réglé sur ordinateur ne baisse pas les lecteurs du téléphone", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await context.addInitScript(() =>
      localStorage.setItem("snitch.volume", "0.1"),
    );
    await page.goto(`/clips/${clipId}`);
    const video = page.locator("video");
    await expect(video).toBeVisible();
    await expect(page.getByRole("slider", { name: "Volume" })).toHaveCount(0);
    const volume = () => video.evaluate((e: HTMLVideoElement) => e.volume);
    await expect.poll(volume).toBe(1);
    // The choice made on a computer is kept for it.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByRole("slider", { name: "Volume" })).toHaveValue(
      "10",
    );
    await context.close();
  });

  test("rien ne bouge quand la personne l'a demandé, pellicule et recherche en cours comprises", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.route("**/api/voice-matching/status/events", (route) =>
      route.abort(),
    );
    await page.route("**/api/voice-matching/status", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        json: { ...(await response.json()), running: true },
      });
    });
    await page.goto("/library?folder=league%2F2026");
    await page.getByRole("link", { name: /match\.mp4/ }).click();
    await page.getByRole("button", { name: "Show clips" }).click();
    await expect(page.locator("#clip-strip")).toBeVisible();
    expect(await moving(page)).toEqual([]);
    await page.goto("/people/verification");
    await expect(page.getByTestId("matching-status")).toHaveAttribute(
      "data-state",
      "in_progress",
      { timeout: 15_000 },
    );
    expect(await moving(page)).toEqual([]);
    await context.close();
  });

  test("couché, la transcription est à côté de la vidéo", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(`/clips/${clipId}`);
    await expect(tab(page, "Clips")).toBeVisible();
    const video = (await page.locator("video").boundingBox())!;
    const text = (await page
      .getByRole("tabpanel", { name: /Transcript/ })
      .boundingBox())!;
    expect(text.x).toBeGreaterThanOrEqual(video.x + video.width);
    expect(text.y).toBeLessThan(video.y + video.height);
    await context.close();
  });

  test("le rappel de configuration garde son texte sur toute la largeur", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.setViewportSize(SIZES[0]);
    await page.goto("/library");
    const banner = page.getByRole("region", { name: "Setup" });
    const text = (await banner.locator("p").last().boundingBox())!;
    const resume = (await banner.getByRole("link").boundingBox())!;
    expect(text.width).toBeGreaterThan(180);
    expect(resume.y).toBeGreaterThanOrEqual(text.y + text.height);
    // An inner screen is for its content.
    await page.goto(`/clips/${clipId}`);
    await expect(page.locator("video")).toBeVisible();
    await expect(banner).toBeHidden();
    await context.close();
  });

  test("une fenêtre reste entière quand le clavier prend la moitié de l'écran", async ({
    browser,
  }) => {
    const { context, page } = await phone(browser);
    await page.goto(`/clips/${clipId}`);
    await page.getByRole("button", { name: "Edit metadata" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.setViewportSize({ width: 375, height: 330 });
    const box = (await dialog.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(330);
    const save = dialog.getByRole("button", { name: "Save" });
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeInViewport();
    await context.close();
  });

  test("une liste qui échoue le dit et se relance", async ({ browser }) => {
    const { context, page } = await phone(browser);
    let broken = true;
    await page.route("**/api/library/explorer?*", (route) =>
      broken
        ? route.fulfill({ status: 500, json: { error: "internal" } })
        : route.continue(),
    );
    await page.goto("/library");
    await expect(page.getByRole("alert")).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    broken = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(
      page.getByRole("link", { name: `Open the clip ${CLIP}` }),
    ).toBeVisible();
    await context.close();
  });
});
