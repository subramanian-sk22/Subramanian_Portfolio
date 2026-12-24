import { expect, test } from "@playwright/test";
import { answer } from "../src/data/knowledge";
test("frameworks lead both views and demos respond", async ({ page }) => {
  const names = ["SKFlow DSML", "SK Canvas ZK Studios"];
  for (const w of [320, 390, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/?viewport=" + w + "#projects");
    await page.locator("#projects .chips").getByText("Frameworks").click();
    await expect(page.locator(".showcase h3")).toHaveText(names);
    await page.getByText("Run time", { exact: true }).click();
    await expect(page.locator(".run").first()).toContainText("0.250 s");
    await page.getByLabel("Horizontal position").press("ArrowRight");
    await page.getByLabel("Peach").click();
    await expect(page.locator(".builder pre")).toContainText("left: 57");
    await expect(page.locator(".builder pre")).toContainText("0xFFFFAC75");
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(w);
    if (w === 1440)
      await page
        .locator(".showcase")
        .first()
        .screenshot({ path: "outputs/frameworks.png" });
  }
  await page.goto("/recruiter");
  expect(
    (await page.locator('a[href^="/projects/"]').allTextContents())
      .slice(0, 2)
      .map((s) => s.split(" ↗")[0]),
  ).toEqual(names);
  expect(answer("Python framework")).toContain(names[0]);
  expect(answer("Flutter framework")).toContain(names[1]);
});
