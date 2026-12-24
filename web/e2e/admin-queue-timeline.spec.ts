import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  request,
  test,
  type APIRequestContext,
  type Browser,
} from "@playwright/test";
import { uploadClip } from "./library-fixture";
import {
  ADMIN,
  installAdministrator,
  sessionFor,
  setAccountLanguage,
} from "./shell-fixture";

// The event timeline of the history and the planning form, on the real
// API. Every journey owns its clips (unique names, no fixed account, no count shared with another
// test) and leaves nothing active behind.

const origin = () => process.env.SNITCH_TEST_URL!;
let sequence = 0;
const unique = (label: string) =>
  `synthetic-frise-${label}-${Date.now()}-${sequence++}`;

type Admin = { api: APIRequestContext; csrf: string };

async function admin(): Promise<Admin> {
  await installAdministrator().catch(() => undefined);
  const api = await request.newContext({
    baseURL: origin(),
    extraHTTPHeaders: { Origin: origin() },
    storageState: await sessionFor(ADMIN),
  });
  return {
    api,
    csrf: (await (await api.get("/api/auth/me")).json()).csrf_token,
  };
}

const post = (a: Admin, path: string, data?: unknown) =>
  a.api.post(path, { headers: { "X-CSRF-Token": a.csrf }, data });

async function chooseTrack(a: Admin, clip: number) {
  const response = await a.api.put(`/api/admin/clips/${clip}/audio-track`, {
    headers: { "X-CSRF-Token": a.csrf },
    data: { audio_stream_index: 2 },
  });
  expect(response.ok()).toBe(true);
}

/** A test Worker claims the transcription of the clip and fails it once, with a model and a cause. */
async function failOnce(a: Admin, clip: number, workerName: string) {
  const created = await post(a, "/api/admin/workers", {
    name: workerName,
    max_concurrency: 1,
  });
  const worker = (await created.json()) as { id: number; token: string };
  const call = async (path: string, body?: unknown, lease?: string) => {
    const response = await a.api.post(path, {
      data: body,
      headers: {
        Authorization: `Bearer ${worker.token}`,
        ...(lease ? { "X-Worker-Lease-Token": lease } : {}),
      },
    });
    expect(response.ok(), path).toBe(true);
    return response.json().catch(() => null);
  };
  await call("/api/worker/pulse", {
    capacity: 1,
    supported_steps: ["transcription.audio.*"],
  });
  // A task left over by an earlier journey of the shared database is cancelled, not run.
  let claimed = await call("/api/worker/jobs/claim");
  for (let n = 0; n < 10 && claimed?.job && claimed.job.clip_id !== clip; n++) {
    await a.api.delete(`/api/admin/jobs/${claimed.job.id}`, {
      headers: { "X-CSRF-Token": a.csrf },
    });
    claimed = await call("/api/worker/jobs/claim");
  }
  expect(claimed?.job?.clip_id).toBe(clip);
  await call(
    `/api/worker/jobs/${claimed.job.id}/fail`,
    {
      error: "whisper_model_missing",
      provider: "whisper",
      model: "synthetic-model-v1",
    },
    claimed.lease_token,
  );
}

async function open(browser: Browser, language: "fr" | "en", tab: string) {
  // The account's language wins over the browser's: set it, whatever a journey before left.
  await setAccountLanguage(ADMIN, language);
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  const page = await context.newPage();
  await page.goto(`/queue?tab=${tab}`);
  return { context, page };
}

const words = {
  en: {
    details: "Steps and events",
    search: "Search a clip",
    attempt: "Attempt 1",
    worker: "Worker",
    started: "Attempt started",
    retry: "Retry scheduled",
    cause: "Cause",
    action: "Advised action",
  },
  fr: {
    details: "Étapes et événements",
    search: "Rechercher un clip",
    attempt: "Tentative 1",
    worker: "Worker",
    started: "Tentative démarrée",
    retry: "Nouvel essai prévu",
    cause: "Cause",
    action: "Action conseillée",
  },
} as const;

for (const language of ["en", "fr"] as const) {
  const w = words[language];
  test(`la frise de l'historique montre les événements de chaque étape (${language})`, async ({
    browser,
  }) => {
    const a = await admin();
    const name = unique("timeline");
    const clip = await uploadClip(`${name}.mp4`, "shared");
    const workerName = unique("worker");
    expect(
      (
        await post(a, `/api/admin/clips/${clip}/analysis`, { scope: "full" })
      ).ok(),
    ).toBe(true);
    await chooseTrack(a, clip);
    await failOnce(a, clip, workerName);
    expect(
      (await post(a, `/api/admin/clips/${clip}/analysis/cancel`)).ok(),
    ).toBe(true);

    const { context, page } = await open(browser, language, "history");
    const history = page.locator("[data-history]");
    await history.getByLabel(w.search).fill(name);
    await history
      .getByRole("button", { name: /^(Search|Rechercher)$/ })
      .click();
    const run = history.locator("[data-history-run]").filter({ hasText: name });
    await expect(run).toHaveCount(1);
    await run.getByRole("button", { name: w.details }).click();

    const step = run.locator('[data-history-step="transcription"]');
    const events = step.locator("[data-timeline] [data-timeline-event]");
    await expect(events).toHaveCount(2);
    const started = step.locator('[data-timeline-event="attempt_started"]');
    await expect(started).toContainText(w.started);
    await expect(started).toContainText(w.attempt);
    await expect(started).toContainText(workerName);
    const retry = step.locator('[data-timeline-event="retry_scheduled"]');
    await expect(retry).toContainText(w.retry);
    await expect(retry).toContainText("synthetic-model-v1");
    await expect(retry).toContainText(workerName);
    await expect(retry).toContainText(w.cause);
    await expect(retry.locator("[data-failure-code]")).toHaveText(
      "whisper_model_missing",
    );
    await expect(retry).toContainText(w.action);
    await expect(retry.locator("time")).toHaveAttribute(
      "datetime",
      /\d{4}-\d{2}-\d{2}T/,
    );
    // Never a raw error text nor a path.
    await expect(history).not.toContainText("last_error");
    await expect(history).not.toContainText("/tmp");

    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    expect(violations).toEqual([]);
    await context.close();
  });
}

const automatic = {
  en: {
    clip: "Clip number",
    open: "Schedule a task",
    start: "Schedule",
    full: "Full analysis",
    everything: /Redo everything/,
    chosen: "Run chosen steps again",
    replaced: /you confirm first/,
    needStep: "Choose at least one step to run again.",
    unknown: /does not exist or is not visible/,
    started: "Analysis started.",
  },
  fr: {
    clip: "Numéro du clip",
    open: "Planifier une tâche",
    start: "Planifier",
    full: "Analyse complète",
    everything: /Tout refaire/,
    chosen: "Relancer des étapes",
    replaced: /une confirmation est demandée/,
    needStep: "Choisissez au moins une étape à relancer.",
    unknown: /n’existe pas ou ne vous est pas visible/,
    started: "Analyse lancée.",
  },
} as const;

for (const language of ["en", "fr"] as const) {
  const w = automatic[language];
  test(`le formulaire planifie une analyse complète ou des étapes choisies, et en dit les conséquences (${language})`, async ({
    browser,
  }) => {
    const a = await admin();
    const clip = await uploadClip(`${unique("auto")}.mp4`, "shared");
    const other = await uploadClip(`${unique("auto-other")}.mp4`, "shared");
    const { context, page } = await open(browser, language, "waiting");

    // The full analysis is the default choice.
    await page.getByRole("button", { name: w.open }).click();
    const form = page.locator("[data-plan]");
    await expect(form.getByRole("radio", { name: w.full })).toBeChecked();
    await expect(
      form.getByRole("checkbox", { name: w.everything }),
    ).not.toBeChecked();

    // An invalid combination is refused with a useful message before anything is sent.
    await form.getByLabel(w.clip, { exact: true }).fill(String(clip));
    await form.getByRole("radio", { name: w.chosen }).check();
    await expect(form.getByText(w.needStep)).toBeVisible();
    await expect(form.getByRole("button", { name: w.start })).toBeDisabled();
    await form.getByRole("radio", { name: w.full }).check();
    await form.getByRole("checkbox", { name: w.everything }).check();
    await expect(form.getByText(w.replaced)).toBeVisible();
    await expect(form.getByText(w.needStep)).toHaveCount(0);

    // A clip that does not exist is refused by the server, in the reader's language.
    await form.getByLabel(w.clip, { exact: true }).fill("2147483000");
    await form.getByRole("button", { name: w.start }).click();
    await expect(form.getByRole("alert")).toContainText(w.unknown);

    // A full analysis starts and its row shows up at once, no reload.
    await form.getByLabel(w.clip, { exact: true }).fill(String(clip));
    await form.getByRole("button", { name: w.start }).click();
    await expect(form.getByText(w.started)).toBeVisible();
    await expect(page.locator(`[data-run-card="${clip}"]`)).toBeVisible({
      timeout: 5000,
    });
    const run = await (
      await a.api.get(`/api/admin/clips/${clip}/analysis`)
    ).json();
    expect(run.run.scope).toBe("full");
    expect(run.run.mode).toBe("full");
    // The single task stays refused while an analysis is active on the clip.
    const refused = await post(a, `/api/admin/clips/${clip}/transcription`, {});
    expect(refused.status()).toBe(409);

    // Chosen steps are accepted on another clip.
    await form.getByLabel(w.clip, { exact: true }).fill(String(other));
    await form.getByRole("radio", { name: w.chosen }).check();
    await form.getByRole("checkbox").first().check();
    await form.getByRole("button", { name: w.start }).click();
    await expect(page.locator(`[data-run-card="${other}"]`)).toBeVisible({
      timeout: 5000,
    });

    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    expect(violations).toEqual([]);
    for (const id of [clip, other])
      await post(a, `/api/admin/clips/${id}/analysis/cancel`);
    await context.close();
    await a.api.dispose();
  });
}
