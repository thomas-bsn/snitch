import AxeBuilder from "@axe-core/playwright";
import { expect, request, test, type Page } from "@playwright/test";
import { ADMIN, installAdministrator, sessionFor } from "./shell-fixture";

// The "Library" and "Access and outputs" screens of the administration (#281): a failed read can be
// tried again, a failure is never announced as a success, and every decision fits a phone.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe.serial("écrans Bibliothèque et Accès et sorties", () => {
  test.beforeAll(installAdministrator);
  test.beforeEach(async ({ context }) => {
    await context.addCookies((await sessionFor(ADMIN)).cookies);
  });

  for (const { path, api, ready } of [
    { path: "folders", api: "video-root", ready: "Root folder accessible" },
    { path: "metadata", api: "metadata-location", ready: "Country" },
    { path: "users", api: "members", ready: "Edit administrator" },
    { path: "users/signups", api: "settings", ready: "No sign-ups awaiting" },
    {
      path: "users/signups",
      api: "folder-requests",
      ready: "No folder request awaiting",
    },
    {
      path: "users/person-links",
      api: "person-link-requests*",
      ready: "No pending request",
    },
    {
      path: "notifications",
      api: "notification-webhook",
      ready: "Webhook address",
    },
  ])
    test(`une lecture en échec se retente : ${path} (${api})`, async ({
      page,
    }) => {
      await page.route(`**/api/admin/${api}`, (route) =>
        route.fulfill({ status: 503, json: { error: "unavailable" } }),
      );
      await page.goto(`/admin/${path}`);
      await expect(page.getByRole("alert")).toHaveCount(1);
      const content = page.getByLabel(ready).or(page.getByText(ready)).first();
      await expect(content).toHaveCount(0);
      await page.unroute(`**/api/admin/${api}`);
      await page.getByRole("button", { name: "Try again" }).click();
      await expect(content).toBeVisible();
      await expect(page.getByRole("alert")).toHaveCount(0);
    });

  test("les dates : un échec est une erreur, le retraitement se confirme", async ({
    page,
  }) => {
    await page.goto("/admin/metadata");
    const alert = page.getByRole("alert");
    const status = page.getByRole("status");
    const reprocess = page.getByRole("button", { name: "Reprocess metadata" });
    await page.getByLabel("Country").selectOption("FR");
    // The clips are dated with the saved time zone, not with the one being chosen.
    await expect(reprocess).toBeDisabled();

    await page.route("**/api/admin/metadata-location", (route) =>
      route.fulfill({ status: 503, json: { error: "unavailable" } }),
    );
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(alert).toBeVisible();
    await expect(status).toHaveCount(0);
    await expect(reprocess).toBeDisabled();
    await page.unroute("**/api/admin/metadata-location");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(status).toHaveText("Location saved.");
    await expect(alert).toHaveCount(0);

    let runs = 0;
    let broken = true;
    await page.route("**/api/admin/clip-metadata/reprocess*", (route) => {
      runs += 1;
      return broken
        ? route.fulfill({ status: 503, json: { error: "unavailable" } })
        : route.fulfill({
            json: { updated: 3, unavailable: 1, next: 4, done: true },
          });
    });
    await reprocess.click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("Manual corrections");
    await expectNoViolations(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(reprocess).toBeFocused();
    expect(runs).toBe(0);

    await reprocess.click();
    await dialog.getByRole("button", { name: "Reprocess metadata" }).click();
    await expect(alert).toBeVisible();
    await expect(status).toHaveCount(0);
    broken = false;
    await reprocess.click();
    await dialog.getByRole("button", { name: "Reprocess metadata" }).click();
    await expect(status).toHaveText("3 clips processed; 1 unavailable.");
    await expect(alert).toHaveCount(0);
    expect(runs).toBe(2);
  });

  test("à 320 px, une inscription au nom long se décide sans déborder", async ({
    page,
  }) => {
    const name = "synthetic-newcomer-with-a-rather-long-name";
    const origin = process.env.SNITCH_TEST_URL!;
    const guest = await request.newContext({
      baseURL: origin,
      extraHTTPHeaders: { Origin: origin },
    });
    const registered = await guest.post("/api/auth/register", {
      data: { username: name, password: "synthetic-password-789" },
    });
    expect(registered.status()).toBe(201);
    await guest.dispose();
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/admin/users/signups");
    const refuse = page.getByRole("button", { name: `Refuse ${name}` });
    for (const button of [
      page.getByRole("button", { name: `Approve ${name}` }),
      refuse,
    ]) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      // The label stays inside its button.
      expect(
        await button.evaluate(
          (el) =>
            el.scrollHeight <= el.clientHeight &&
            el.scrollWidth <= el.clientWidth,
        ),
      ).toBe(true);
    }
    await expectNoViolations(page);
    for (const path of [
      "users/signups",
      "users",
      "users/person-links",
      "notifications",
      "exports",
      "folders",
      "metadata",
    ]) {
      await page.goto(`/admin/${path}`);
      await expect(
        page.getByRole("heading", { level: 2 }).first(),
      ).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(await overflow(page), path).toBeLessThanOrEqual(0);
    }
  });

  test("la clé maître est signalée comme un secret avant d'être affichée", async ({
    page,
  }) => {
    await page.goto("/admin/exports");
    const key = page.getByRole("region", { name: "Master key" });
    await expect(key).toContainText("Secret");
    await expect(key).toContainText("decrypts every secret stored by Snitch");
    await expect(key.getByRole("textbox")).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Corrected segments" }),
    ).not.toContainText("Secret");
    await key.getByRole("button", { name: "Export master key" }).click();
    await expect(key.getByRole("textbox", { name: "Master key" })).toHaveValue(
      /.+/,
    );
    await expectNoViolations(page);
  });
});
