import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

export default defineConfig({
  testDir: "./tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  reportSlowTests: null,
  reporter: "list",
  timeout: 40_000,
  use: {
    baseURL: "http://127.0.0.1:4175",
    viewport: { width: 1366, height: 850 },
    timezoneId: "America/Chicago",
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    actionTimeout: 5_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "node tests/serve-fixture.mjs",
    // The Worker can listen a few milliseconds before the schema is ready.
    wait: { stdout: /Ready http:\/\/127\.0\.0\.1:4175/ },
    gracefulShutdown: { signal: "SIGTERM", timeout: 2500 },
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
