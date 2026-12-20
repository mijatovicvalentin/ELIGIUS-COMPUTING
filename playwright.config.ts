import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 90000,
  expect: { timeout: 35000 },
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3040",
    channel: process.env.CHROME_CHANNEL,
    headless: true,
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3040",
    url: "http://127.0.0.1:3040",
    reuseExistingServer: true,
    timeout: 60000,
  },
});
