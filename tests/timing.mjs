import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ reducedMotion: "reduce" });
await page.addInitScript(() => {
  window.timings = {};
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      if (e.interactionId)
        window.timings[e.interactionId] = Math.max(
          window.timings[e.interactionId] || 0,
          e.duration,
        );
  }).observe({ type: "event", durationThreshold: 16, buffered: true });
});
await page.goto(process.env.TEST_URL || "http://127.0.0.1:4173");
await page.waitForFunction(() =>
  document.querySelector(".clock")?.textContent.includes("M IST"),
);
for (const selector of [
  'header [aria-label="Toggle theme"]',
  'header [aria-label="Toggle theme"]',
  ".ask",
  "dialog .icon",
  "#skills button",
  "dialog .icon",
  ".map button",
  ".phone>button",
  "#certifications button:nth-child(2)",
  ".cert",
  "dialog .icon",
  "#lab summary",
]) {
  await page.locator(selector).first().click({ timeout: 4000 });
  await page.waitForTimeout(250);
}
console.log(
  await page.evaluate(() => ({
    interactions: performance.interactionCount,
    longest: Math.max(0, ...Object.values(window.timings)),
    measured: window.timings,
  })),
);
await browser.close();
