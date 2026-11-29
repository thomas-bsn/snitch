import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { startFakeAsr } from "./fake-asr";
import { ADMIN, installAdministrator, sessionFor } from "./shell-fixture";

// The transcription server of Administration, Transcription (#285), against a synthetic server on 127.0.0.1.
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("serveur de transcription : test réel, clé gardée, modèle choisi dans la liste", async ({
  browser,
}) => {
  // Built at run time so that no secret scanner mistakes this synthetic value for a real key.
  const key = ["synthetic", "asr", "key", "0123"].join("-");
  const asr = await startFakeAsr(["fixture/whisper-small"], key);
  await installAdministrator();
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  await page.goto("/admin/transcription");
  await page.getByLabel("Whisper/Speaches server URL").fill(asr.url);
  const test = page.getByRole("button", { name: "Test the connection" });

  // Reachable is not operational: without the key the server refuses.
  await test.click();
  await expect(
    page.getByText("The server refuses the key: enter the right one."),
  ).toBeVisible();
  await page.getByLabel("API key (optional)").fill(key);
  await test.click();
  await expect(page.getByText("1 models listed by the server.")).toBeVisible();
  await expect(page.getByText("Choose a model, then test again")).toBeVisible();

  // A model the server does not have is never sent a sample.
  await page.getByLabel("Library model").fill("absent-model");
  await test.click();
  await expect(page.getByText("The model is not on this server")).toBeVisible();
  await expect(page.getByText("transcribed a one-second")).toHaveCount(0);

  await page.getByLabel("Library model").fill("fixture/whisper-small");
  await test.click();
  await expect(
    page.getByText("The model transcribed a one-second test sample"),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Language" }).fill("fren");
  await page.getByRole("combobox", { name: "Language" }).press("Enter");
  await page.getByRole("button", { name: "Save and version" }).click();
  await expect(
    page.getByText("Saved, not yet tested from a Worker."),
  ).toBeVisible();

  // The key is never shown again; a blank field keeps it, and the saved key still works for the saved address.
  await page.reload();
  await expect(page.getByLabel("API key (optional)")).toHaveValue("");
  await expect(page.getByText("A key is saved.")).toBeVisible();
  expect(await page.content()).not.toContain(key);
  await page.getByRole("button", { name: "Test the connection" }).click();
  await expect(
    page.getByText("The model transcribed a one-second test sample"),
  ).toBeVisible();

  // The Speaches guide is documentation only: copyable commands, nothing run by Snitch.
  await page.getByText("Install my transcription server").click();
  await expect(
    page.getByText(/docker run .*--env API_KEY .*speaches:latest-cpu/),
  ).toBeVisible();
  await page.getByLabel("Linux, Docker, NVIDIA GPU (CUDA)").check();
  await expect(
    page.getByText(/--gpus=all ghcr\.io\/speaches-ai\/speaches:latest-cuda/),
  ).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(tags).analyze()).violations,
  ).toEqual([]);
  await context.close();
  await asr.close();
});
