import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  CLIP,
  overflow,
  phone,
  prepareMobileInstance,
  tab,
} from "./mobile-fixture";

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
const screens = (clipId: number, personId: number) => [
  "/library",
  "/library?view=icons",
  "/library?folder=league%2F2026&state=analyzed",
  "/search",
  "/search?q=jou%C3%A9",
  "/search?q=introuvable",
  `/clips/${clipId}`,
  "/clips/999999",
  "/people",
  `/people/${personId}`,
  "/people/verification",
  `/people/verification?clip=${clipId}`,
  "/people/groups",
  "/queue",
  "/queue?tab=errors",
  "/queue?tab=history",
  "/more",
  "/import",
  "/notifications",
  "/account",
  "/account/voice",
  "/admin",
  "/admin/workers",
  "/admin/workers/new",
  "/admin/worker-updates",
  "/admin/transcription",
  "/admin/transcription/vocabulary",
  "/admin/voice",
  "/admin/benchmark",
  "/admin/benchmark/results",
  "/admin/semantic",
  "/admin/folders",
  "/admin/metadata",
  "/admin/users",
  "/admin/users/signups",
  "/admin/users/person-links",
  "/admin/notifications",
  "/admin/exports",
  "/setup",
  "/nowhere",
];

/** The screen, its content arrived. */
async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(page.locator("h1").first()).toBeAttached();
  await expect(page.getByText(/^Loading/)).toHaveCount(0);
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
      "button, a, input, select, textarea, [role=tab]",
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
      const around = getComputedStyle(target, "::after");
      const area =
        around.position === "absolute" ? parseFloat(around.height) : 0;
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

test.describe("écrans sur téléphone", () => {
  let clipId: number;
  let personId: number;
  test.beforeAll(async () => {
    ({ clipId, personId } = await prepareMobileInstance());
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
      for (const fault of await faults(on))
        problems.push(`${address}: ${fault}`);
      await on.setViewportSize(SIZES[0]);
      await on.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const wide = await overflow(on);
      if (wide > 0)
        problems.push(
          `${address} with text at 200 %: ${wide}px too wide (${await culprits(on)})`,
        );
    };
    for (const address of screens(clipId, personId)) await visit(page, address);
    const out = await guest.newPage();
    for (const address of signedOut) await visit(out, address);
    expect(problems).toEqual([]);
    await guest.close();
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
      for (const address of screens(clipId, personId))
        await check(page, address);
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
    await page.getByRole("menuitem", { name: "Properties" }).click();
    await expect(page.getByRole("dialog")).toContainText(CLIP);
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
    await playAt(81);
    await expect(line).toBeInViewport();
    await expect(video).toBeInViewport({ ratio: 0.9 });

    // Someone who scrolls is reading: the text does not run away.
    await page.evaluate(() => {
      window.dispatchEvent(new Event("touchmove"));
      window.scrollTo(0, 0);
    });
    await playAt(91);
    await expect(
      page.getByText("Phrase numéro 45", { exact: true }),
    ).not.toBeInViewport();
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
