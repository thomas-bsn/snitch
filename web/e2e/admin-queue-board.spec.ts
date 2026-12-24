import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  request,
  test,
  type APIRequestContext,
  type Browser,
  type Page,
} from "@playwright/test";
import { uploadClip } from "./library-fixture";
import {
  everyState,
  liveQueue,
  run as syntheticRun,
  serveQueue,
  step,
  steps,
  task,
} from "./queue-fixture";
import {
  ADMIN,
  installAdministrator,
  sessionFor,
  setAccountLanguage,
} from "./shell-fixture";

// The sections of the Task Queue, the panel of a clip, the causes of failure and their advised
// actions, the transitions, the load summary and the reconnection of the live view. Every journey owns its clips (unique
// names, no fixed account, no count shared with another test) and cancels what it started.

const origin = () => process.env.SNITCH_TEST_URL!;

type Admin = {
  api: APIRequestContext;
  csrf: string;
  start: (clip: number) => Promise<void>;
  chooseTrack: (clip: number) => Promise<void>;
  cancel: (clip: number) => Promise<void>;
};

async function admin(): Promise<Admin> {
  await installAdministrator().catch(() => undefined);
  const api = await request.newContext({
    baseURL: origin(),
    extraHTTPHeaders: { Origin: origin() },
    storageState: await sessionFor(ADMIN),
  });
  const csrf = (await (await api.get("/api/auth/me")).json()).csrf_token;
  const headers = { "X-CSRF-Token": csrf };
  return {
    api,
    csrf,
    start: async (clip) => {
      const response = await api.post(`/api/admin/clips/${clip}/analysis`, {
        headers,
        data: { scope: "full" },
      });
      expect(response.ok()).toBe(true);
    },
    chooseTrack: async (clip) => {
      const response = await api.put(`/api/admin/clips/${clip}/audio-track`, {
        headers,
        data: { audio_stream_index: 2 },
      });
      expect(response.ok()).toBe(true);
    },
    cancel: async (clip) => {
      await api.post(`/api/admin/clips/${clip}/analysis/cancel`, { headers });
    },
  };
}

let sequence = 0;
const unique = (label: string) =>
  `synthetic-board-${label}-${Date.now()}-${sequence++}.mp4`;

/** A test Worker that claims the queued transcription of a clip and either fails or finishes it. */
async function runWorker(
  a: Admin,
  clip: number,
  outcome: { fail: string } | { complete: true },
) {
  const created = await a.api.post("/api/admin/workers", {
    headers: { "X-CSRF-Token": a.csrf },
    data: { name: unique("worker").replace(".mp4", ""), max_concurrency: 1 },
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
  try {
    await call("/api/worker/pulse", {
      capacity: 1,
      supported_steps: ["transcription.audio.*"],
    });
    // A task left over by an earlier journey of the shared database is cancelled, not run.
    let claimed = await call("/api/worker/jobs/claim");
    for (
      let n = 0;
      n < 10 && claimed?.job && claimed.job.clip_id !== clip;
      n++
    ) {
      await a.api.delete(`/api/admin/jobs/${claimed.job.id}`, {
        headers: { "X-CSRF-Token": a.csrf },
      });
      claimed = await call("/api/worker/jobs/claim");
    }
    expect(claimed?.job?.clip_id).toBe(clip);
    if ("fail" in outcome)
      await call(
        `/api/worker/jobs/${claimed.job.id}/fail`,
        { error: outcome.fail },
        claimed.lease_token,
      );
    else
      await call(
        `/api/worker/jobs/${claimed.job.id}/complete`,
        {
          input_version: claimed.job.input_version,
          result: {
            provider: "fixture",
            model: "deterministic-v1",
            version: "deterministic-v1",
            language: "fr",
            audio_stream_index: 2,
            segments: [
              {
                start: 0.2,
                end: 0.9,
                text: "Bonjour",
                words: [{ word: "Bonjour", start: 0.2, end: 0.9 }],
              },
            ],
          },
        },
        claimed.lease_token,
      );
  } finally {
    await a.api.delete(`/api/admin/workers/${worker.id}`, {
      headers: { "X-CSRF-Token": a.csrf },
    });
  }
}

async function open(
  browser: Browser,
  options: {
    language?: "fr" | "en";
    theme?: "light" | "dark";
    viewport?: { width: number; height: number };
    tab?: string;
  } = {},
) {
  // The account's language wins over the browser's: set it, whatever a journey before left.
  await setAccountLanguage(ADMIN, options.language ?? "en");
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
    viewport: options.viewport,
  });
  await context.addInitScript((theme) => {
    if (theme) localStorage.setItem("snitch-ui-theme", theme);
  }, options.theme);
  const page = await context.newPage();
  await page.goto(options.tab ? `/queue?tab=${options.tab}` : "/queue");
  return { context, page };
}

const card = (page: Page, clip: number) =>
  page.locator(`[data-run-card="${clip}"]`);
const count = (page: Page, tab: string) =>
  page.locator(`[data-count="${tab}"]`);
const panel = (page: Page) => page.locator("[data-clip-panel]");
const openPanel = async (page: Page, clip: number) => {
  await card(page, clip).getByRole("button").click();
  await expect(page.locator(`[data-clip-panel="${clip}"]`)).toBeVisible();
};

test("chaque analyse est une ligne de l'onglet de son état, et avance sans recharger", async ({
  browser,
}) => {
  const a = await admin();
  const blocked = await uploadClip(unique("blocked"), "shared");
  const waiting = await uploadClip(unique("waiting"), "shared");
  const { context, page } = await open(browser, { tab: "waiting" });
  await expect(page.getByRole("status").first()).toHaveText("Live updates on");
  await a.start(blocked);
  await a.start(waiting);
  await a.chooseTrack(waiting);

  const tabs = page.getByRole("navigation", { name: "Queue sections" });
  expect(
    (await tabs.getByRole("link").allTextContents()).map((text) =>
      text.replace(/\d+$/, ""),
    ),
  ).toEqual([
    "In progress",
    "Waiting",
    "Errors",
    "To review",
    "Done",
    "History",
  ]);

  // Both analyses are still at their first step, whatever it is waiting for.
  await expect(card(page, blocked)).toContainText(
    "Waiting for a compatible Worker",
  );
  await expect(card(page, waiting)).toBeVisible();
  // The counter is the number of rows of the section.
  await expect(count(page, "waiting")).toHaveText(
    String(await page.locator("[data-run-card]").count()),
  );
  // Waiting for a Worker advises to start one.
  await openPanel(page, waiting);
  await expect(panel(page)).toContainText("install or start a Worker");
  const transcription = panel(page).locator('[data-step="transcription"]');
  await expect(transcription).toContainText("Waiting");

  // Once the transcription is done the analysis moves on, without a reload.
  await runWorker(a, waiting, { complete: true });
  await expect(transcription.locator('[data-state="done"]')).toBeVisible({
    timeout: 20000,
  });
  await page.keyboard.press("Escape");
  await expect(card(page, blocked)).toBeVisible();

  await a.cancel(blocked);
  await a.cancel(waiting);
  await context.close();
  await a.api.dispose();
});

test("plus de vingt analyses actives sont toutes affichées, sans pagination", async ({
  browser,
}) => {
  const a = await admin();
  const clips: number[] = [];
  for (let n = 0; n < 22; n++)
    clips.push(await uploadClip(unique(`many-${n}`), "shared"));
  for (const clip of clips) await a.start(clip);
  const { context, page } = await open(browser, { tab: "waiting" });
  for (const clip of clips)
    await expect(card(page, clip)).toHaveCount(1, { timeout: 20000 });
  await expect(page.getByRole("button", { name: /next|page/i })).toHaveCount(0);
  await expect(card(page, clips[0])).toHaveCSS("content-visibility", "auto");
  for (const clip of clips) await a.cancel(clip);
  await context.close();
  await a.api.dispose();
});

test("un onglet très chargé n'affiche d'abord qu'une fenêtre de lignes et dit combien il en reste", async ({
  browser,
}) => {
  // 130 synthetic runs at the same step, served in place of the real queue: no clip is created.
  await setAccountLanguage(ADMIN, "en");
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  await serveQueue(context, {
    queue: {
      ...everyState(),
      active: Array.from({ length: 130 }, (_, i) =>
        syntheticRun(i + 1, "active", steps("done", "waiting")),
      ),
      tasks: [],
    },
  });
  const page = await context.newPage();
  await page.goto("/queue?tab=waiting");
  await expect(count(page, "waiting")).toHaveText("130", { timeout: 20000 });
  // Only a window of rows is drawn, and the rest is said, never hidden.
  await expect(page.locator("[data-run-card]")).toHaveCount(50);
  const more = page.locator("[data-more]");
  await expect(more).toContainText("50 of 130 clips shown");
  await more.getByRole("button", { name: "Show 80 more" }).click();
  await expect(page.locator("[data-run-card]")).toHaveCount(130);
  await expect(more).toHaveCount(0);
  await context.close();
});

for (const language of ["en", "fr"] as const) {
  test(`une cause d'échec montre son texte, son code et l'action conseillée (${language})`, async ({
    browser,
  }) => {
    const a = await admin();
    const clip = await uploadClip(unique("failed"), "shared");
    await a.start(clip);
    await a.chooseTrack(clip);
    await runWorker(a, clip, { fail: "invalid_input" });
    const { context, page } = await open(browser, { language, tab: "errors" });
    // The row says the step and the cause; the panel adds the code and the advice.
    await expect(card(page, clip)).toContainText(
      language === "en" ? "Invalid media" : "Média invalide",
    );
    await openPanel(page, clip);
    const failure = panel(page).locator("[data-failure]");
    await expect(failure).toBeVisible();
    await expect(failure.locator("[data-failure-code]")).toHaveText(
      "invalid_input",
    );
    if (language === "en") {
      await expect(failure).toContainText("Invalid media");
      await expect(failure).toContainText("Check the clip media.");
    } else {
      await expect(failure).toContainText("Média invalide");
      await expect(failure).toContainText("Vérifier le média du clip.");
    }
    // The Worker and the attempts of the step are one click away, as the server recorded them.
    const failed = panel(page).locator('[data-step="transcription"]');
    await expect(failed.locator("[data-worker]")).toBeVisible();
    await failed.getByRole("button", { name: /Transcription/ }).click();
    await expect(
      failed.locator('[data-timeline-event="marked_dead"]'),
    ).toBeVisible();
    // A dead analysis stays in the errors, with its state.
    await expect(panel(page).locator("[data-run-status]")).toHaveText(
      language === "en" ? "Partly failed" : "Échec partiel",
    );
    await context.close();
    await a.api.dispose();
  });
}

test("la barre de résumé suit la charge du serveur", async ({ browser }) => {
  const a = await admin();
  const clip = await uploadClip(unique("summary"), "shared");
  await a.start(clip);
  const { context, page } = await open(browser);
  const summary = page.locator("[data-queue-summary]");
  await expect(summary).toBeVisible();
  const queue = await (await a.api.get("/api/admin/analysis/queue")).json();
  await expect(summary).toContainText(
    `${queue.summary.running_tasks} of ${queue.summary.max_concurrency}`,
  );
  // Pausing applies at once, says what it does, and comes from the server's own state.
  await expect(page.locator("[data-paused]")).toHaveCount(0);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.locator("[data-paused]")).toContainText("paused");
  expect(
    (await (await a.api.get("/api/admin/analysis/queue")).json()).summary
      .paused,
  ).toBe(true);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(page.locator("[data-paused]")).toHaveCount(0);
  await expect(page.getByLabel("Simultaneous tasks")).toHaveValue(
    String(queue.summary.max_concurrency),
  );
  await a.cancel(clip);
  await context.close();
  await a.api.dispose();
});

test("la reconnexion garde la dernière vue et le repli est suspendu onglet caché", async ({
  browser,
}) => {
  const a = await admin();
  const clip = await uploadClip(unique("reconnect"), "shared");
  const late = await uploadClip(unique("reconnect-late"), "shared");
  await a.start(clip);
  await setAccountLanguage(ADMIN, "en");
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
  });
  // A browser keeps an open stream through a cut, so the page starts with its stream refused
  // (the polling fallback then carries the view); the cut of the polling comes next.
  let streamCut = true;
  let pollCut = false;
  const polls: number[] = [];
  await context.route(
    /\/api\/admin\/analysis\/queue\/events(\?.*)?$/,
    (route) =>
      streamCut ? route.abort("connectionrefused") : route.continue(),
  );
  await context.route(/\/api\/admin\/analysis\/queue$/, (route) => {
    polls.push(Date.now());
    return pollCut ? route.abort("connectionrefused") : route.continue();
  });
  const page = await context.newPage();
  await page.goto("/queue?tab=waiting");
  await expect(card(page, clip)).toBeVisible();
  await expect(page.getByRole("status").first()).toHaveText("Reconnecting…");

  // Everything is out of reach: the last view stays, no global error screen.
  pollCut = true;
  await a.start(late);
  await page.waitForTimeout(6000);
  await expect(card(page, clip)).toBeVisible();
  await expect(card(page, late)).toHaveCount(0);
  await expect(page.getByRole("status").first()).toHaveText("Reconnecting…");
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Hidden tab: the polling fallback is suspended.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const before = polls.length;
  await page.waitForTimeout(7000);
  expect(polls.length).toBe(before);

  // Back in view and back online: it resumes, catches up and the live view returns.
  pollCut = false;
  streamCut = false;
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(() => polls.length, { timeout: 15000 })
    .toBeGreaterThan(before);
  await expect(card(page, late)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("status").first()).toHaveText("Live updates on", {
    timeout: 20000,
  });
  await expect(card(page, clip)).toBeVisible();
  await a.cancel(clip);
  await a.cancel(late);
  await context.close();
  await a.api.dispose();
});

for (const width of [320, 390]) {
  test(`à ${width} px la page ne défile pas, dit l'état et l'étape, et se touche au doigt`, async ({
    browser,
  }) => {
    const a = await admin();
    const clip = await uploadClip(unique("mobile"), "shared");
    await a.start(clip);
    await a.chooseTrack(clip);
    const { context, page } = await open(browser, {
      language: "fr",
      viewport: { width, height: 844 },
      tab: "waiting",
    });
    await expect(card(page, clip).locator("[data-state]")).toHaveText(
      "En attente",
    );
    await expect(card(page, clip).getByText("· Transcription")).toBeVisible();
    // Why it waits, and since when, without opening it.
    await expect(card(page, clip).locator("[title]").first()).toBeVisible();
    await expect(card(page, clip).getByRole("time")).toBeVisible();
    const fits = async () => {
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
      const small = await page
        .locator(
          "main button, main a, main select, [role=dialog] button, [role=dialog] a",
        )
        .evaluateAll((elements) =>
          elements.flatMap((element) => {
            const box = element.getBoundingClientRect();
            return box.width > 0 && (box.width < 44 || box.height < 44)
              ? [`${element.textContent} ${box.width}x${box.height}`]
              : [];
          }),
        );
      expect(small).toEqual([]);
    };
    await fits();
    await page.getByRole("button", { name: "Planifier une tâche" }).click();
    await fits();
    // The panel takes the whole screen.
    await openPanel(page, clip);
    await fits();
    const box = await page.getByRole("dialog").boundingBox();
    expect(box!.width).toBe(width);
    await a.cancel(clip);
    await context.close();
    await a.api.dispose();
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`la liste, le panneau et les causes passent l'accessibilité, thème ${theme}`, async ({
    browser,
  }) => {
    const a = await admin();
    const failed = await uploadClip(unique("axe-failed"), "shared");
    const waiting = await uploadClip(unique("axe-waiting"), "shared");
    await a.start(failed);
    await a.chooseTrack(failed);
    await runWorker(a, failed, { fail: "invalid_input" });
    await a.start(waiting);
    await a.chooseTrack(waiting);
    const { context, page } = await open(browser, { theme, tab: "waiting" });
    const audit = async () =>
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await expect(card(page, waiting)).toBeVisible();
    await audit();
    await page
      .getByRole("navigation", { name: "Queue sections" })
      .getByRole("link", { name: /Errors/ })
      .click();
    await expect(card(page, failed)).toBeVisible();
    await page.getByRole("button", { name: "Schedule a task" }).click();
    await audit();
    await openPanel(page, failed);
    await expect(panel(page).locator("[data-failure]")).toBeVisible();
    await panel(page)
      .getByRole("button", { name: "Log: Transcription" })
      .click();
    await expect(panel(page).locator("[data-timeline]")).toBeVisible();
    await audit();
    await a.cancel(waiting);
    await context.close();
    await a.api.dispose();
  });
}

async function synthetic(
  browser: Browser,
  options: { reducedMotion?: "reduce" } = {},
) {
  await admin().then((a) => a.api.dispose());
  await setAccountLanguage(ADMIN, "en");
  const context = await browser.newContext({
    storageState: await sessionFor(ADMIN),
    ...options,
  });
  return { context, queue: everyState() };
}

test("26 clips de tous les états : une ligne par clip, dans un seul onglet, avec son compteur", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  // An unknown step, a failure while another branch still runs, and a loose task on a finished clip.
  queue.active.push(
    syntheticRun(9001, "active", [
      step("preparation", "done"),
      step("sorcery", "waiting", { reason: "mystery" }),
    ]),
    syntheticRun(
      9002,
      "active",
      steps(
        "done",
        "done",
        ["failed", { failure_code: "worker_failed" }],
        "running",
        "waiting",
      ),
    ),
  );
  queue.tasks.push(
    task(602, 8060, { status: "leased", step: "voice.diarization.2" }),
    task(603, 9008, {
      clip_name: "orphan-task",
      step: "sorcery.audio.2",
      status: "dead",
      failure_code: "worker_failed",
      recommended_action: "check_worker_logs",
    }),
  );
  await liveQueue(context, queue);
  const page = await context.newPage();
  const expected = {
    running: [8001, 8002, 8003, 8060],
    waiting: [
      ...Array.from({ length: 12 }, (_, i) => 8010 + i),
      8030,
      9001,
      8070,
    ],
    errors: [8040, 8041, 8042, 9002, 9008],
    review: [8050, 8051, 8052],
    done: [8061, 8062],
  };
  for (const [tab, clips] of Object.entries(expected)) {
    await page.goto(`/queue?tab=${tab}`);
    await expect(count(page, tab)).toHaveText(String(clips.length));
    const shown = await page
      .locator("[data-run-card]")
      .evaluateAll((rows) =>
        rows.map((row) => Number(row.getAttribute("data-run-card"))),
      );
    expect(shown.sort()).toEqual([...clips].sort());
    await expect(
      page
        .getByRole("navigation", { name: "Queue sections" })
        .locator("[aria-current=page]"),
    ).toHaveCount(1);
  }

  // Two running branches are both named, and nothing is ever a percentage.
  await page.goto("/queue");
  await expect(card(page, 8002)).toContainText("Indexing, Voice detection");
  await expect(card(page, 8002).locator("[data-segment]")).toHaveCount(6);
  await expect(page.locator("[data-queue-list]")).not.toContainText("%");
  // The loose task of a finished clip is in the panel of that clip, with its actions.
  await openPanel(page, 8060);
  await expect(
    panel(page)
      .locator('[data-task-card="602"]')
      .getByRole("button", { name: "Cancel" }),
  ).toBeVisible();
  await expect(panel(page).locator("[data-location-path]")).toHaveText(
    "/videos/Valorant/simulated-8060.mp4",
  );

  // An unknown step is an alert, never silently dropped.
  await page.goto("/queue?tab=waiting");
  await expect(card(page, 9001)).toContainText("sorcery");
  await openPanel(page, 9001);
  await expect(panel(page).getByRole("alert")).toContainText("sorcery");
  // A task that no run follows and whose step is unknown is an alert too.
  await page.goto("/queue?tab=errors");
  await openPanel(page, 9008);
  const orphan = panel(page).locator('[data-task-card="603"]');
  await expect(orphan.getByRole("alert")).toBeVisible();
  await expect(orphan).toContainText("worker_failed");
  await expect(orphan).toContainText("Check the Worker logs.");
  await expect(orphan.getByRole("button", { name: "Retry" })).toBeVisible();
  // A human decision leads to the screen that takes it.
  await page.goto("/queue?tab=review");
  await openPanel(page, 8051);
  await expect(panel(page).locator("[data-review-link]")).toHaveAttribute(
    "href",
    "/people/verification?clip=8051",
  );
  await context.close();
});

test("un clip qui change d'onglet dit où il va, et son panneau le suit", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  const push = await liveQueue(context, queue);
  const page = await context.newPage();
  await page.goto("/queue");
  const animation = (clip: number) =>
    card(page, clip).evaluate((el) => getComputedStyle(el).animationName);
  await expect(card(page, 8001)).toBeVisible();
  // Nothing moves on arrival on the page: nothing changed.
  expect(await animation(8001)).toBe("none");
  await openPanel(page, 8001);

  const failed = structuredClone(queue);
  failed.active[0] = syntheticRun(
    8001,
    "failed",
    steps("done", ["failed", { failure_code: "invalid_input" }], "blocked"),
    { clip_name: "Clutch 1v4 sur Haven" },
  );
  failed.active.push(syntheticRun(9100, "active", steps("running", "waiting")));
  await push(page, failed);
  // The panel stays on its clip.
  await expect(panel(page).locator("[data-run-status]")).toHaveText(
    "Partly failed",
  );
  await expect(panel(page)).toContainText("Invalid media");
  // The row stays at its place and says where the clip went; so does a screen reader.
  await expect(count(page, "running")).toHaveText("3");
  await expect(count(page, "errors")).toHaveText("4");
  await expect(page.locator("[data-announce]")).toHaveText(
    "Clutch 1v4 sur Haven: Moved to Errors",
  );
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator("[data-run-card]").first()).toHaveAttribute(
    "data-run-card",
    "8001",
  );
  await expect(card(page, 8001)).toHaveAttribute("data-moved", "errors");
  await expect(card(page, 8001)).toContainText("Moved to Errors");
  // Only the clip that really arrived is animated.
  expect(await animation(9100)).toBe("queue-arrive");
  expect(await animation(8002)).toBe("none");
  await expect(card(page, 8001)).toHaveCount(0, { timeout: 12000 });

  // A finished analysis the queue no longer lists is said to be in the history.
  const gone = structuredClone(failed);
  gone.active = gone.active.filter((run) => run.id !== 8003);
  await push(page, gone);
  await expect(card(page, 8003)).toContainText("Moved to History");
  await context.close();
});

test("avec les animations réduites, rien ne bouge", async ({ browser }) => {
  const { context, queue } = await synthetic(browser, {
    reducedMotion: "reduce",
  });
  const push = await liveQueue(context, queue);
  const page = await context.newPage();
  await page.goto("/queue");
  await expect(card(page, 8001)).toBeVisible();
  queue.active.push(syntheticRun(9100, "active", steps("running", "waiting")));
  await push(page, queue);
  await expect(card(page, 9100)).toBeVisible();
  const moving = await page
    .locator("[data-queue-list], [data-queue-list] *")
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { animationName } = getComputedStyle(el);
        // A thumbnail replaced since the query is detached: it has no computed style.
        return !el.isConnected || animationName === "none"
          ? []
          : [`${animationName}: ${el.outerHTML.slice(0, 200)}`];
      }),
    );
  expect(moving).toEqual([]);
  await context.close();
});

test("au clavier, le panneau garde le focus, Échap le ferme et le rend", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  const push = await liveQueue(context, queue);
  const page = await context.newPage();
  await page.goto("/queue?tab=errors");
  const row = card(page, 8040).getByRole("button");
  await row.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Triple but en or" });
  await expect(dialog).toBeVisible();
  for (let n = 0; n < 12; n++) {
    await page.keyboard.press("Tab");
    // At the end the focus wraps to the start, one frame later.
    await expect
      .poll(() =>
        page.evaluate(() => !!document.activeElement?.closest("[role=dialog]")),
      )
      .toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(row).toBeFocused();

  // The clip leaves the section while its panel is open: the focus still has a place to go.
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await push(page, {
    ...queue,
    active: queue.active.filter((run) => run.id !== 8040),
  });
  await expect(dialog).toContainText("has left the queue");
  await expect(card(page, 8040)).toHaveCount(0, { timeout: 12000 });
  await page.keyboard.press("Escape");
  await expect(
    page.locator('[aria-current="page"][href*="tab=errors"]'),
  ).toBeFocused();
  await context.close();
});

test("l'indexation de toute la Racine tient en une ligne, ses erreurs à la demande", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  await liveQueue(context, queue);
  await context.route("**/api/admin/library/index-runs/current", (route) =>
    route.fulfill({
      json: {
        run: {
          id: 1,
          mode: "full",
          status: "running",
          created_at: new Date().toISOString(),
          finished_at: null,
          total: 1290,
          indexed: 1276,
          failed: 2,
          pending: 12,
          analysis_started: 1270,
          waiting_for_worker: false,
          failures: [{ path: "folder/broken.mp4", code: "unreadable" }],
        },
      },
    }),
  );
  const page = await context.newPage();
  await page.goto("/queue?tab=waiting");
  const batch = page.getByRole("region", {
    name: "Index the whole video root",
  });
  await expect(batch).toContainText("1276 / 1290");
  await expect(batch.getByText("folder/broken.mp4")).toBeHidden();
  await batch.getByRole("button", { name: /2 videos/ }).click();
  await expect(batch.getByText("folder/broken.mp4")).toBeVisible();
  await expect(batch.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.locator("[data-run-card]")).toHaveCount(14);
  await context.close();
});

test("une première lecture en échec se retente, et laisse la pause et la concurrence", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  const held = { queue };
  await serveQueue(context, held);
  let broken = true;
  await context.route(/\/api\/admin\/analysis\/queue$/, (route) =>
    broken
      ? route.fulfill({ status: 500, json: { error: "internal_error" } })
      : route.fallback(),
  );
  const page = await context.newPage();
  await page.goto("/queue");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByText("Loading")).toHaveCount(0);
  // The controls are read apart: they say what the server really holds.
  await expect(page.getByLabel("Simultaneous tasks")).toBeVisible();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.locator("[data-paused]")).toBeVisible();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(page.locator("[data-paused]")).toHaveCount(0);

  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(card(page, 8001)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  // A later failure keeps the last view, and the controls still follow the server.
  broken = true;
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.locator("[data-paused]")).toBeVisible();
  await expect(card(page, 8001)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(page.locator("[data-paused]")).toHaveCount(0);
  await context.close();
});

test("une ligne dit ce qui avance encore, et une tâche perdue ne cache pas une voix à vérifier", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  queue.active.push(
    syntheticRun(
      9002,
      "active",
      steps("done", "done", "failed", "running", "waiting"),
    ),
    syntheticRun(
      9003,
      "active",
      steps(
        "done",
        ["blocked", { reason: "audio_publication_changed" }],
        "waiting",
        "running",
        "waiting",
      ),
      { clip_name: "" },
    ),
  );
  queue.tasks.push(
    task(604, 8051, { status: "dead", failure_code: "worker_failed" }),
  );
  await liveQueue(context, queue);
  const page = await context.newPage();
  await page.goto("/queue?tab=errors");
  await expect(card(page, 9002)).toContainText(
    "Still running: Voice detection",
  );
  await expect(card(page, 8040)).not.toContainText("Still running");
  await expect(card(page, 8051)).toHaveCount(0);
  // The time an analysis took, from its own dates.
  await expect(card(page, 8040)).toContainText("Total 19:00");

  await page.goto("/queue?tab=review");
  await expect(card(page, 9003)).toContainText(
    "Still running: Voice detection",
  );
  await expect(card(page, 9003)).toContainText("Clip no. 9003");
  await expect(card(page, 8051)).toContainText("Voices to check (2)");
  await expect(card(page, 8051)).toContainText("Also failed: Transcription");
  await openPanel(page, 8051);
  await expect(panel(page)).toContainText("Last activity: ");
  const dead = panel(page).locator('[data-task-card="604"]');
  await expect(dead).toContainText("Cause: Worker failure");
  await expect(dead.getByRole("button", { name: "Retry" })).toBeVisible();

  await page.goto("/queue");
  await expect(card(page, 8001)).toContainText(/Step 3:\d\d/);
  await context.close();
});

test("un clip poussé hors des terminés n'est pas annoncé", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  const push = await liveQueue(context, queue);
  const page = await context.newPage();
  await page.goto("/queue");
  await expect(card(page, 8001)).toBeVisible();
  const next = structuredClone(queue);
  next.active = next.active.filter((run) => run.id !== 8001);
  next.completed = [
    syntheticRun(8001, "completed", steps("done"), {
      clip_name: "Clutch 1v4 sur Haven",
    }),
    ...queue.completed.slice(0, 2),
  ];
  await push(page, next);
  await expect(page.locator("[data-announce]")).toHaveText(
    "Clutch 1v4 sur Haven: Moved to Done",
  );
  await context.close();
});

test("l'historique ouvert suit les analyses qui finissent et se retente", async ({
  browser,
}) => {
  const { context, queue } = await synthetic(browser);
  const push = await liveQueue(context, queue);
  let broken = true;
  let items = [syntheticRun(7001, "completed", steps("done"))];
  await context.route("**/api/admin/analysis/history*", (route) => {
    const params = new URL(route.request().url()).searchParams;
    return broken
      ? route.fulfill({ status: 500, json: { error: "internal_error" } })
      : route.fulfill({
          json: {
            items: params.get("q") === "simulated" ? items : [],
            total: 25,
            page: Number(params.get("page")),
            page_size: 10,
          },
        });
  });
  const page = await context.newPage();
  await page.goto("/queue?tab=history");
  const history = page.locator("[data-history]");
  await expect(history.getByRole("alert")).toBeVisible();
  broken = false;
  await history.getByRole("button", { name: "Try again" }).click();
  await expect(history.getByRole("alert")).toHaveCount(0);

  await history.getByLabel("Search a clip").fill("simulated");
  await history.getByRole("button", { name: "Search" }).click();
  await history.getByRole("button", { name: "Next" }).click();
  await expect(history).toContainText("Page 2");
  await expect(history.locator("[data-history-run]")).toHaveCount(1);

  // An analysis finishes: the same page of the same search is read again.
  const finish = (id: number) => {
    queue.active = queue.active.filter((run) => run.id !== id);
    const run = syntheticRun(id, "completed", steps("done"));
    queue.completed = [run, ...queue.completed].slice(0, 3);
    items = [run, ...items];
    return push(page, queue);
  };
  await finish(8001);
  await expect(history.locator('[data-history-run="8001"]')).toBeVisible();
  await expect(history).toContainText("Page 2");
  await expect(history.getByLabel("Search a clip")).toHaveValue("simulated");

  // A refresh that fails keeps the list and can be tried again.
  broken = true;
  await finish(8002);
  await expect(history.getByRole("alert")).toBeVisible();
  await expect(history.locator('[data-history-run="8001"]')).toBeVisible();
  broken = false;
  await history.getByRole("button", { name: "Try again" }).click();
  await expect(history.locator('[data-history-run="8002"]')).toBeVisible();
  await expect(history.getByRole("alert")).toHaveCount(0);
  await context.close();
});
