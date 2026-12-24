import { existsSync } from "node:fs";
import { defineConfig, devices, webkit } from "@playwright/test";

const MOBILE = /\/mobile-[^/]*\.spec\.ts$/;
// The phone journeys also run on Safari's engine, once it is installed: npx playwright install webkit.
const safari = existsSync(webkit.executablePath());
if (!safari) console.warn("WebKit is not installed: iPhone journeys skipped");

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  use: {
    baseURL: process.env.SNITCH_TEST_URL ?? "http://localhost:8080",
    headless: true,
    actionTimeout: 15000,
    // The theme follows the device by default: pin it so screens render the same everywhere.
    colorScheme: "light",
  },
  projects: [
    { name: "desktop", testIgnore: MOBILE },
    { name: "android", testMatch: MOBILE, use: devices["Pixel 7"] },
    ...(safari
      ? [{ name: "iphone", testMatch: MOBILE, use: devices["iPhone 14"] }]
      : []),
  ],
  reporter: "list",
});
