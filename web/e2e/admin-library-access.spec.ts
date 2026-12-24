import AxeBuilder from "@axe-core/playwright";
import { expect, request, test, type Page } from "@playwright/test";
import {
  ADMIN,
  OPERATOR,
  createOperator,
  installAdministrator,
  sessionFor,
} from "./shell-fixture";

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
    await dialog.getByRole("button", { name: "Reprocess" }).click();
    await expect(alert).toBeVisible();
    await expect(status).toHaveCount(0);
    broken = false;
    await reprocess.click();
    await dialog.getByRole("button", { name: "Reprocess" }).click();
    await expect(status).toHaveText("3 clips processed; 1 unavailable.");
    await expect(alert).toHaveCount(0);
    expect(runs).toBe(2);
  });

  test("pendant le retraitement des dates, le fuseau ne change pas", async ({
    page,
  }) => {
    await page.goto("/admin/metadata");
    await page.getByLabel("Country").selectOption("FR");
    const save = page.getByRole("button", { name: "Save", exact: true });
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Location saved.");
    let finish = () => {};
    const held = new Promise<void>((resolve) => (finish = resolve));
    await page.route("**/api/admin/clip-metadata/reprocess*", async (route) => {
      await held;
      await route.fulfill({
        json: { updated: 3, unavailable: 0, next: 4, done: true },
      });
    });
    await page.getByRole("button", { name: "Reprocess metadata" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Reprocess" })
      .click();
    await expect(save).toBeDisabled();
    await expect(page.getByLabel("Country")).toBeDisabled();
    await expect(page.getByLabel("Time zone")).toBeDisabled();
    finish();
    await expect(page.getByRole("status")).toContainText("3 clips processed");
    await expect(save).toBeEnabled();
  });

  test("l'indexation de la Racine est une section de l'écran Dossiers", async ({
    page,
  }) => {
    await page.route("**/api/admin/sources", async (route) => {
      const real = await route.fetch();
      const body = await real.json();
      await route.fulfill({
        json: {
          ...body,
          items: [
            {
              id: 1,
              name: "Root",
              path: "/videos",
              managed_root: true,
              health: "ready",
            },
          ],
        },
      });
    });
    await page.goto("/admin/folders");
    await expect(
      page.getByRole("heading", {
        level: 3,
        name: "Index the whole video root",
      }),
    ).toBeVisible();
    await expectNoViolations(page);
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

  test.describe("pour un Administrateur qui n'est pas Super-administrateur", () => {
    test.beforeAll(createOperator);
    test.beforeEach(async ({ context }) => {
      await context.clearCookies();
      await context.addCookies((await sessionFor(OPERATOR)).cookies);
    });

    test("il décide une inscription, mais ne fait que lire les réglages Discord et le bot", async ({
      page,
    }) => {
      const origin = process.env.SNITCH_TEST_URL!;
      const guest = await request.newContext({
        baseURL: origin,
        extraHTTPHeaders: { Origin: origin },
      });
      const registered = await guest.post("/api/auth/register", {
        data: { username: "newcomer", password: "synthetic-password-789" },
      });
      expect(registered.status()).toBe(201);
      await guest.dispose();
      // A connected bot, without calling Discord.
      await page.route("**/api/admin/discord-bot", (route) =>
        route.fulfill({
          json: {
            status: "connected",
            bot_name: "synthetic-bot",
            last_error: "",
            running: false,
            last_refreshed: 0,
            last_failed: 0,
          },
        }),
      );
      await page.goto("/admin/users/signups");
      await page.getByRole("button", { name: "Approve newcomer" }).click();
      await expect(page.getByRole("status")).toHaveText("Changes saved.");
      await expect(
        page.getByRole("button", { name: "Approve newcomer" }),
      ).toHaveCount(0);

      await page.getByText("Sign-up and Discord settings").click();
      await expect(
        page.getByText("Only the Super-administrator can change these"),
      ).toBeVisible();
      await expect(
        page.getByLabel("Require approval for sign-ups"),
      ).toBeDisabled();
      await expect(page.getByLabel("Discord application ID")).toBeDisabled();
      await expect(
        page.getByLabel("Discord application secret"),
      ).toBeDisabled();
      await expect(page.getByLabel("Discord return address")).toHaveAttribute(
        "readonly",
      );
      await expect(
        page.getByRole("button", { name: "Save settings" }),
      ).toHaveCount(0);

      await page.getByText("Discord Bot — Profile Pictures").click();
      await expect(
        page.getByText("Only the Super-administrator can configure the bot."),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Sync Now" }),
      ).toBeEnabled();
      await expect(page.getByLabel("Bot Token")).toHaveCount(0);
      for (const name of ["Save new token", "Test Connection", "Disconnect"])
        await expect(page.getByRole("button", { name })).toHaveCount(0);
      await expectNoViolations(page);
    });

    test("il lit l'état du webhook sans pouvoir y toucher", async ({
      page,
    }) => {
      await page.route("**/api/admin/notification-webhook", (route) =>
        route.fulfill({
          json: {
            configured: true,
            enabled: true,
            categories: ["access_requests"],
            hint: "4455",
            last_status: "failed",
            last_error: "http_404",
            last_attempt_at: null,
            last_success_at: null,
            pending: 0,
            failed: 1,
            deliveries: [],
            audit: [],
          },
        }),
      );
      await page.goto("/admin/notifications");
      await expect(page.getByTestId("webhook-state")).toHaveText(
        "Enabled (webhook …4455)",
      );
      await expect(
        page.getByText("Only the Super-administrator can configure the"),
      ).toBeVisible();
      // The advice is one this role can follow.
      await expect(
        page.getByRole("status").filter({ hasText: "delivery" }),
      ).toContainText("Tell the Super-administrator");
      const screen = page.getByRole("main");
      await expect(screen.getByRole("textbox")).toHaveCount(0);
      await expect(screen.getByRole("checkbox")).toHaveCount(0);
      for (const name of ["Save", "Send a test message", "Remove the webhook"])
        await expect(page.getByRole("button", { name })).toHaveCount(0);
      await expectNoViolations(page);
    });

    test("il télécharge les segments corrigés et ne voit rien de la clé maître", async ({
      page,
    }) => {
      await page.goto("/admin/exports");
      const downloading = page.waitForEvent("download");
      await page
        .getByRole("link", { name: "Download corrected segments" })
        .click();
      expect((await downloading).suggestedFilename()).toBe(
        "segment-corrections.ndjson",
      );
      await expect(page.getByRole("main")).not.toContainText(/master key/i);
      await expectNoViolations(page);
    });

    test("il règle les dossiers et les dates", async ({ page }) => {
      await page.goto("/admin/folders");
      const automatic = page.getByRole("checkbox", {
        name: "Full automatic analysis",
      });
      await automatic.uncheck();
      await expect(automatic).toBeEnabled();
      await page.reload();
      await expect(automatic).not.toBeChecked();
      await automatic.check();
      await expect(automatic).toBeEnabled();
      await expect(
        page.getByLabel("Root folder accessible to Snitch"),
      ).toBeEditable();
      await expect(
        page.getByRole("button", { name: "Save folder" }),
      ).toBeEnabled();
      await page.goto("/admin/metadata");
      await page.getByLabel("Country").selectOption("BE");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByRole("status")).toHaveText("Location saved.");
    });

    test("le Super-administrateur est en lecture seule, un membre se modifie sans changer de rôle", async ({
      page,
    }) => {
      await page.goto("/admin/users");
      const panel = page.getByRole("dialog");
      await page.getByRole("button", { name: "Edit administrator" }).click();
      await expect(panel).toContainText("You cannot edit this account.");
      await expect(panel.getByLabel("Username")).toHaveAttribute("readonly");
      await expect(panel.getByRole("button", { name: "Save" })).toBeDisabled();
      for (const name of [
        "Set a temporary password",
        /Sign out everywhere/,
        "Delete member",
      ])
        await expect(panel.getByRole("button", { name })).toHaveCount(0);
      await panel.getByRole("button", { name: "Close" }).click();
      await page.getByRole("button", { name: "Edit newcomer" }).click();
      await expect(panel.getByLabel("Role", { exact: true })).toBeDisabled();
      await panel.getByLabel("Display name").fill("Synthetic newcomer");
      await panel.getByRole("button", { name: "Save" }).click();
      await expect(panel.getByRole("status")).toContainText("Changes saved");
    });

    test("le serveur refuse les actions réservées, même sans passer par l'écran", async ({
      page,
    }) => {
      const headers = {
        Origin: process.env.SNITCH_TEST_URL!,
        "X-CSRF-Token": (await (await page.request.get("/api/auth/me")).json())
          .csrf_token,
      };
      const { items }: { items: { id: number; username: string }[] } = await (
        await page.request.get("/api/admin/members")
      ).json();
      const owner = `/api/admin/members/${items.find((m) => m.username === ADMIN.username)!.id}`;
      const reserved = "super_administrator_required";
      for (const [method, path, error, data] of [
        ["POST", "/api/admin/master-key/export", reserved],
        ["PUT", "/api/admin/settings", reserved, { client_id: "x" }],
        ["PUT", "/api/admin/discord-bot", reserved, { token: "synthetic" }],
        ["DELETE", "/api/admin/discord-bot", reserved],
        ["POST", "/api/admin/discord-bot/test", reserved],
        ["PUT", "/api/admin/notification-webhook", reserved, {}],
        ["DELETE", "/api/admin/notification-webhook", reserved],
        ["POST", "/api/admin/notification-webhook/test", reserved],
        ["PATCH", owner, "member_protected", { display_name: "x" }],
        ["POST", `${owner}/password`, "member_protected"],
        ["DELETE", `${owner}/sessions`, "member_protected"],
      ] as [string, string, string, object?][]) {
        const response = await page.request.fetch(path, {
          method,
          headers,
          data,
        });
        expect(response.status(), `${method} ${path}`).toBe(403);
        expect(await response.json(), `${method} ${path}`).toEqual({ error });
      }
    });
  });
});
