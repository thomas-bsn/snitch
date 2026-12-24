import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN, installAdministrator, sessionFor } from "./shell-fixture";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function upload(page: Page, name: string, seed: number) {
  await page.goto("/import");
  await page.getByLabel("choose files").setInputFiles({
    name,
    mimeType: "video/mp4",
    buffer: Buffer.alloc(20000 + seed, seed),
  });
  await expect(
    page.getByRole("listitem").filter({ hasText: name }),
  ).toContainText("Added to the library", { timeout: 30000 });
}

test("l'administrateur pilote la file et voit les dossiers disponibles", async ({
  browser,
}) => {
  await installAdministrator();
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  // A technical task that no analysis follows has its own row, live, with its actions in the panel.
  const rowOf = (clipId: number) => page.locator(`[data-run-card="${clipId}"]`);
  const panelOf = (clipId: number) =>
    page.locator(`[data-clip-panel="${clipId}"] [data-task-card]`);

  // Concurrency and pause apply at once, and survive a reload.
  await page.goto("/queue");
  const saved = () =>
    page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/admin/job-controls") &&
        r.request().method() === "PUT" &&
        r.ok(),
    );
  const concurrency = saved();
  await page.getByLabel("Simultaneous tasks").selectOption("3");
  await concurrency;
  const paused = saved();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await paused;
  await page.reload();
  await expect(page.getByLabel("Simultaneous tasks")).toHaveValue("3");
  await expect(page.locator("[data-paused]")).toBeVisible();
  const resumed = saved();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await resumed;
  await expect(page.locator("[data-paused]")).toHaveCount(0);

  // A worker that can transcribe makes the transcription step available in the form.
  await upload(page, "synthetic-a.mp4", 1);
  await upload(page, "synthetic-b.mp4", 2);
  const me = await (await page.request.get("/api/auth/me")).json();
  const headers = {
    Origin: process.env.SNITCH_TEST_URL!,
    "X-CSRF-Token": me.csrf_token,
  };
  const clips = await (await page.request.get("/api/clips")).json();
  const clipA = clips.items.find(
    (clip: { original_name: string }) =>
      clip.original_name === "synthetic-a.mp4",
  ).id;
  const clipB = clips.items.find(
    (clip: { original_name: string }) =>
      clip.original_name === "synthetic-b.mp4",
  ).id;
  const workerResponse = await page.request.post("/api/admin/workers", {
    headers,
    data: { name: "fixture-worker", max_concurrency: 1 },
  });
  expect(workerResponse.status()).toBe(201);
  const worker = await workerResponse.json();
  const authorization = { Authorization: `Bearer ${worker.token}` };
  expect(
    (
      await page.request.post("/api/worker/pulse", {
        headers: authorization,
        data: { capacity: 1, supported_steps: ["transcription.*"] },
      })
    ).ok(),
  ).toBe(true);

  // Scheduling from the queue page: the clip and the step, nothing else.
  expect(
    (
      await page.request.put(`/api/admin/clips/${clipA}/audio-track`, {
        headers,
        data: { audio_stream_index: 2 },
      })
    ).ok(),
  ).toBe(true);
  await page.goto("/queue?tab=waiting");
  await page.getByRole("button", { name: "Schedule a task" }).click();
  await page.getByLabel("Clip number").fill(String(clipA));
  await page
    .getByRole("radio", { name: "One step, without an analysis" })
    .check();
  await page
    .getByRole("combobox", { name: "Step" })
    .selectOption("transcription");
  const scheduled = page.waitForResponse(
    (r) =>
      r.url().endsWith(`/api/admin/clips/${clipA}/transcription`) &&
      r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Schedule", exact: true }).click();
  const response = await scheduled;
  expect([200, 201], await response.text()).toContain(response.status());
  await expect(rowOf(clipA)).toContainText("Waiting");
  await rowOf(clipA).getByRole("button").click();
  const taskA = panelOf(clipA);
  await expect(taskA).toContainText("Pending");
  await taskA.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(taskA.getByRole("button", { name: "Cancel" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(rowOf(clipA)).toHaveCount(0, { timeout: 12000 });

  // A task that runs out of attempts is retried, read in its history, then cancelled.
  const jobResponse = await page.request.post("/api/admin/jobs", {
    headers,
    data: {
      clip_id: clipB,
      step: "transcription.audio.9",
      input_version: "e2e-v1",
      priority: 1,
      max_attempts: 1,
    },
  });
  expect(jobResponse.status()).toBe(201);
  const job = await jobResponse.json();
  const claim = await (
    await page.request.post("/api/worker/jobs/claim", {
      headers: authorization,
    })
  ).json();
  expect(claim.job.id).toBe(job.id);
  expect(
    (
      await page.request.post(`/api/worker/jobs/${claim.job.id}/fail`, {
        headers: {
          ...authorization,
          "X-Worker-Lease-Token": claim.lease_token,
        },
        data: { error: "invalid_input" },
      })
    ).ok(),
  ).toBe(true);

  // It leaves the waiting section for the errors; its panel follows it from one to the other.
  await page
    .getByRole("navigation", { name: "Queue sections" })
    .getByRole("link", { name: /Errors/ })
    .click();
  await rowOf(clipB).getByRole("button").click();
  const taskB = panelOf(clipB);
  await expect(taskB).toContainText("Exhausted");
  await taskB.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(taskB).toContainText("Pending");
  await taskB.getByRole("button", { name: "Log: Transcription" }).click();
  await expect(taskB).toContainText("Relaunched by administrator");
  await taskB.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(taskB.getByRole("button", { name: "Cancel" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(rowOf(clipB)).toHaveCount(0, { timeout: 12000 });

  // Live queue: no manual refresh, no page to turn, no list of "other" tasks.
  await expect(page.getByRole("status").first()).toHaveText("Live updates on");
  await expect(page.getByRole("button", { name: /refresh/i })).toHaveCount(0);
  await expect(page.getByLabel("Queue pagination")).toHaveCount(0);
  await expect(page.getByText("Other tasks")).toHaveCount(0);

  // The history is a section of its own.
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.locator("[data-history]")).toBeVisible();

  expect(
    (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations,
  ).toEqual([]);

  await page.goto("/admin/folders");
  await expect(
    page.getByLabel("Root folder accessible to Snitch"),
  ).toBeVisible();
  await expect(page.getByText("No watched folders configured.")).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations,
  ).toEqual([]);
  await context.close();
});
