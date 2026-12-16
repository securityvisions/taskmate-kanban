import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const { PW_BROWSER } = process.env;
const browserName = PW_BROWSER === "webkit" || PW_BROWSER === "firefox" ? PW_BROWSER : "chromium";
const host = "127.0.0.1";
const port = { chromium: 4521, firefox: 4522, webkit: 4523 }[browserName];
const baseURL = `http://${host}:${port}/taskmate-kanban/`;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  use: {
    baseURL,
    browserName,
    locale: "fa-IR",
    timezoneId: "Asia/Tehran",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: {
      executablePath:
        browserName !== "chromium"
          ? undefined
          : (process.env.CHROMIUM_PATH ??
            (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)),
    },
  },
  webServer: {
    command: `npm run preview -- --host ${host} --port ${port} --strictPort --base /taskmate-kanban/`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
