import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  ADMIN,
  installAdministrator,
  sessionFor,
  setAccountLanguage,
} from "./shell-fixture";

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Picks the library language in the searchable list, by keyboard: the first match is highlighted. */
async function chooseLanguage(page: Page, search: string, option: string) {
  const language = page.getByRole("combobox", {
    name: "Language",
    exact: true,
  });
  await language.fill(search);
  await expect(page.getByRole("option", { name: option })).toHaveAttribute(
    "data-highlighted",
    "",
  );
  await language.press("Enter");
  await expect(language).toHaveValue(option);
}

test("le profil de bibliothèque et le nom propre du Worker", async ({
  browser,
}) => {
  await installAdministrator();
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  // A screen that could not load says so and can be tried again.
  const pipeline = "**/api/admin/transcription-pipeline";
  await page.route(pipeline, (route) => route.abort());
  await page.goto("/admin/transcription");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await page.unroute(pipeline);
  await page
    .getByRole("main")
    .getByRole("button", { name: "Try again" })
    .click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Transcription" }),
  ).toBeVisible();
  await expect(
    page.getByText("Transcription needs configuration."),
  ).toBeVisible();
  await page
    .getByLabel("Whisper/Speaches server URL")
    .fill("http://fixture:8000");
  await page.getByLabel("Library model").fill("library-model");
  await chooseLanguage(page, "fren", "French (fr)");
  await page.getByRole("button", { name: "Save and version" }).click();
  await expect(
    page.getByText("Saved, not yet tested from a Worker."),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  await page.goto("/admin/workers/new");
  await page.getByLabel("Worker name").fill("fixture-worker");
  await expect(page.getByLabel("Whisper server address")).toHaveValue(
    "http://fixture:8000",
  );
  await page.getByRole("button", { name: "Create the Worker" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await page.goto("/admin/transcription");
  await expect(page.getByLabel("Library model")).toHaveValue("library-model");
  await page
    .getByRole("button", { name: "Worker model fixture-worker" })
    .click();
  await page.getByLabel("Worker model name").fill("server-model");
  await page.getByRole("button", { name: "Save" }).click();
  // Reopen the Worker to see what was kept.
  await page
    .getByRole("button", { name: "Worker model fixture-worker" })
    .click();
  await expect(page.getByLabel("Worker model name")).toHaveValue(
    "server-model",
  );
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByLabel("Library model").fill("new-library-model");
  await page.getByRole("button", { name: "Save and version" }).click();
  await expect(page.getByLabel("Library model")).toHaveValue(
    "new-library-model",
  );
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  await page.getByRole("link", { name: "Vocabulary" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Vocabulary" }),
  ).toBeVisible();
  // One form, opened from the list, for an addition and for a change.
  await page.getByRole("button", { name: "Add term" }).click();
  await page.getByLabel("Term", { exact: true }).fill("Final Fantasy");
  await page.getByLabel("Variants").fill("FF, Final");
  await page.getByLabel("Preferred spelling").fill("Final Fantasy");
  await page.getByRole("button", { name: "Add term" }).click();
  await expect(page.getByText("FF · Final")).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  const term = page.getByRole("listitem").filter({ hasText: "FF · Final" });
  await term.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Preferred spelling").fill("FFXIV");
  await page.getByRole("button", { name: "Save term" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "FFXIV" }),
  ).toBeVisible();
  await page
    .getByRole("listitem")
    .filter({ hasText: "FFXIV" })
    .getByRole("button", { name: "Delete" })
    .click();
  // Nothing is deleted before the confirmation.
  const removal = page.getByRole("alertdialog", { name: "Delete FFXIV?" });
  await removal.getByRole("button", { name: "Cancel" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "FFXIV" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete FFXIV" }).click();
  await removal.getByRole("button", { name: "Delete" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "FFXIV" }),
  ).toHaveCount(0);
  await page.goto("/admin/voice");
  await page
    .getByRole("tab", { name: "Identification and thresholds" })
    .click();
  const state = page.getByRole("region", {
    name: "Automatic voice attribution",
  });
  await expect(state.getByText("Disabled", { exact: true })).toBeVisible();
  await page.locator("summary").click();
  await page.getByLabel("Suggestion threshold").fill("0.70");
  await page.getByRole("button", { name: "Save thresholds" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await page.reload();
  await page
    .getByRole("tab", { name: "Identification and thresholds" })
    .click();
  await page.locator("summary").click();
  await expect(page.getByLabel("Suggestion threshold")).toHaveValue("0.7");
  await page.getByLabel("Minimum confirmations").fill("1");
  await page.getByRole("button", { name: "Save activation criteria" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  const toggle = state.getByRole("switch", {
    name: "Automatic voice attribution",
  });
  await toggle.click();
  const dialog = page.getByRole("alertdialog");
  await expect(
    dialog.getByRole("button", { name: "Enable automatic attribution" }),
  ).toBeDisabled();
  await dialog.getByLabel("Enable even though criteria are unmet").check();
  await dialog
    .getByRole("button", { name: "Enable automatic attribution" })
    .click();
  await expect(state.getByText("Enabled", { exact: true })).toBeVisible();
  await toggle.click();
  await expect(state.getByText("Disabled", { exact: true })).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  await context.close();
});

test("bouton Test indisponible pour un Worker hors ligne", async ({
  browser,
}) => {
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  await page.goto("/admin/transcription");
  // Configure transcription first
  await page
    .getByLabel("Whisper/Speaches server URL")
    .fill("http://fixture:8000");
  await page.getByLabel("Library model").fill("library-model");
  await chooseLanguage(page, "fren", "French (fr)");
  await page.getByRole("button", { name: "Save and version" }).click();
  await expect(
    page.getByText("Saved, not yet tested from a Worker."),
  ).toBeVisible();

  // Create a Worker
  await page.goto("/admin/workers/new");
  await page.getByLabel("Worker name").fill("test-worker-1");
  await expect(page.getByLabel("Whisper server address")).toHaveValue(
    "http://fixture:8000",
  );
  await page.getByRole("button", { name: "Create the Worker" }).click();
  await page.getByRole("button", { name: "Done" }).click();

  // Go back to transcription admin - Worker should appear in the list
  await page.goto("/admin/transcription");

  const workers = page.getByRole("region", { name: "Workers" });
  const workerRow = workers
    .getByRole("listitem")
    .filter({ hasText: "test-worker-1" });
  await expect(workerRow).toBeVisible();

  // A newly created Worker is offline and cannot be asked to test yet.
  await expect(
    workerRow.getByRole("button", { name: "Test from Worker" }),
  ).toHaveCount(0);
  await expect(workerRow.getByText("Configuration received")).toBeVisible();

  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  await context.close();
});

test("Workers synthétiques hors ligne", async ({ browser }) => {
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  await page.goto("/admin/transcription");
  // Configure transcription
  await page
    .getByLabel("Whisper/Speaches server URL")
    .fill("http://fixture:8000");
  await page.getByLabel("Library model").fill("library-model");
  await chooseLanguage(page, "fren", "French (fr)");
  await page.getByRole("button", { name: "Save and version" }).click();

  // Create two Workers to test different error states
  await page.goto("/admin/workers/new");
  await page.getByLabel("Worker name").fill("missing-model-worker");
  await expect(page.getByLabel("Whisper server address")).toHaveValue(
    "http://fixture:8000",
  );
  await page.getByRole("button", { name: "Create the Worker" }).click();
  await page.getByRole("button", { name: "Done" }).click();

  await page.goto("/admin/workers/new");
  await page.getByLabel("Worker name").fill("unreachable-worker");
  await page.getByRole("button", { name: "Create the Worker" }).click();
  await page.getByRole("button", { name: "Done" }).click();

  await page.goto("/admin/transcription");

  // Neither synthetic Worker has connected, so neither can run a test.
  for (const name of ["missing-model-worker", "unreachable-worker"]) {
    const row = page
      .getByRole("region", { name: "Workers" })
      .getByRole("listitem")
      .filter({ hasText: name });
    await expect(row.getByText("Configuration received")).toBeVisible();
    await expect(
      row.getByRole("button", { name: "Test from Worker" }),
    ).toHaveCount(0);
  }

  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  await context.close();
});

test("la langue de la bibliothèque se choisit dans la liste des langues de Whisper", async ({
  browser,
}) => {
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  await page.goto("/admin/transcription");
  await page
    .getByLabel("Whisper/Speaches server URL")
    .fill("http://fixture:8000");
  await page.getByLabel("Library model").fill("library-model");

  // Opening the list shows every language Whisper supports, by name and code.
  const language = page.getByRole("combobox", {
    name: "Language",
    exact: true,
  });
  await language.click();
  await expect(language).toHaveAttribute("aria-expanded", "true");
  const listbox = page.getByRole("listbox");
  await expect(listbox.getByRole("option")).toHaveCount(100);
  await expect(
    listbox.getByRole("option", { name: "Hawaiian (haw)" }),
  ).toBeVisible();
  // While the list is open, Base UI hides the rest of the page from assistive technology
  // (aria-hidden), so the open state is checked on the field and its list; the whole page
  // is checked again once the list is closed.
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(tags)
        .include('[role="combobox"]')
        .include('[role="listbox"]')
        .analyze()
    ).violations,
  ).toEqual([]);

  // The search matches the code as well as the name; nothing found is said.
  await language.fill("yue");
  await expect(listbox.getByRole("option")).toHaveCount(1);
  await language.fill("klingon");
  await expect(page.getByText("No language found.")).toBeVisible();
  await language.press("Escape");
  await expect(language).toHaveAttribute("aria-expanded", "false");
  // Leaving without choosing puts back the saved choice (or nothing).
  await expect(language).not.toHaveValue("klingon");

  // Keyboard only: search, move, pick.
  await language.fill("norw");
  await expect(listbox.getByRole("option")).toHaveText([
    "Norwegian (no)",
    "Norwegian Nynorsk (nn)",
  ]);
  // The highlighted option is announced from the field (aria-activedescendant).
  const highlighted = async (name: string) => {
    const option = listbox.getByRole("option", { name });
    await expect(option).toHaveAttribute("data-highlighted", "");
    await expect(language).toHaveAttribute(
      "aria-activedescendant",
      (await option.getAttribute("id"))!,
    );
  };
  await highlighted("Norwegian (no)");
  await language.press("ArrowDown");
  await highlighted("Norwegian Nynorsk (nn)");
  await language.press("Enter");
  await expect(language).toHaveValue("Norwegian Nynorsk (nn)");
  await chooseLanguage(page, "canto", "Cantonese (yue)");
  await page.getByRole("button", { name: "Save and version" }).click();
  await expect(
    page.getByText("Settings saved for future transcriptions."),
  ).toBeVisible();
  // The server receives the Whisper code.
  const saved = await page.request.get("/api/admin/transcription-settings");
  expect((await saved.json()).language).toBe("yue");
  await page.reload();
  await expect(language).toHaveValue("Cantonese (yue)");
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);

  // Names follow the interface language (here in the dark theme).
  await page.evaluate(() => {
    localStorage.setItem("snitch-ui-language", "fr");
    localStorage.setItem("snitch-ui-theme", "dark");
  });
  await page.reload();
  const langue = page.getByRole("combobox", { name: "Langue", exact: true });
  await expect(langue).toHaveValue("Cantonais (yue)");
  await langue.fill("franç");
  await expect(
    page.getByRole("option", { name: "Français (fr)" }),
  ).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(tags)
        .include('[role="combobox"]')
        .include('[role="listbox"]')
        .analyze()
    ).violations,
  ).toEqual([]);
  await langue.press("Escape");
  await context.close();
});

test("une relecture en échec garde la saisie, et l'erreur d'un Worker est dite sous le titre", async ({
  browser,
}) => {
  await setAccountLanguage(ADMIN, "en");
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  const me = await (await page.request.get("/api/auth/me")).json();
  const headers = {
    Origin: process.env.SNITCH_TEST_URL!,
    "X-CSRF-Token": me.csrf_token,
  };
  const { id } = await (
    await page.request.post("/api/admin/workers", {
      headers,
      data: { name: "refused-worker", max_concurrency: 1 },
    })
  ).json();
  await page.route("**/api/admin/workers", async (route) => {
    const body = await (await route.fetch()).json();
    for (const worker of body.items)
      if (worker.id === id)
        worker.transcription_config = {
          ...worker.transcription_config,
          error_code: "connection_failed",
        };
    await route.fulfill({ json: body });
  });
  await page.goto("/admin/transcription");
  await expect(
    page.getByRole("status").filter({ hasText: "refused-worker" }),
  ).toContainText("refused-worker: Connection failed");
  await expect(page.getByText("Connection failed")).toHaveCount(1);

  const model = page.getByLabel("Library model");
  await model.fill("half-typed-model");
  const pipeline = "**/api/admin/transcription-pipeline";
  await page.route(pipeline, (route) =>
    route.fulfill({ status: 500, json: { error: "internal_error" } }),
  );
  await page
    .getByRole("button", { name: "Worker model refused-worker" })
    .click();
  await page.getByLabel("Worker model name").fill("server-model");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("could not be refreshed")).toBeVisible();
  await expect(model).toHaveValue("half-typed-model");
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);

  // What was just saved stays on screen too, even when it cannot be read again.
  await page
    .getByLabel("Whisper/Speaches server URL")
    .fill("http://fixture:8000");
  await chooseLanguage(page, "fren", "French (fr)");
  await page.getByRole("button", { name: "Save and version" }).click();
  await expect(
    page.getByText("Settings saved for future transcriptions."),
  ).toBeVisible();
  await expect(model).toHaveValue("half-typed-model");
  // The refresh that follows the save has failed too, before the server answers again.
  await expect(page.getByText("could not be refreshed")).toBeVisible();
  await page.unroute(pipeline);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("could not be refreshed")).toHaveCount(0);
  await expect(model).toHaveValue("half-typed-model");
  await page.request.delete(`/api/admin/workers/${id}`, { headers });
  await context.close();
});
