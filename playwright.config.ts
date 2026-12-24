import { defineConfig } from "@playwright/test";
export default defineConfig({
  workers: 2,
  timeout: 60000,
  reporter: "list",
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:4173",
    reducedMotion: "reduce",
    actionTimeout: 5000,
  },
  projects: [
    { name: "chrome", use: { channel: "chrome" } },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        launchOptions: {
          executablePath: process.env.FIREFOX_PATH,
          timeout: 15000,
        },
      },
    },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
