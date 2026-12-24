import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("responsive layout", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const w of [1440, 1920, 1024, 768, 430, 390, 375, 320]) {
    await page.setViewportSize({
      width: w,
      height: w > 1200 ? 925 : w > 740 ? 900 : 844,
    });
    await page.waitForTimeout(120);
    const wide = await page.evaluate(() => [
      document.body.scrollWidth,
      innerWidth,
    ]);
    if (wide[0] > wide[1])
      console.log(
        w,
        await page.evaluate(() =>
          [...document.querySelectorAll("body *")]
            .filter((n) => n.getBoundingClientRect().right > innerWidth)
            .slice(0, 8)
            .map((n) => [n.className, n.getBoundingClientRect().right]),
        ),
      );
    expect.soft(wide[0]).toBe(wide[1]);
    if (info.project.name === "chrome")
      await page.screenshot({ path: "outputs/screen-" + w + ".png" });
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator('.mobileNav a[href="#projects"]').click();
  await expect(page).toHaveURL(/#projects/);
  await page.locator('button[aria-label="Ask SK Personal AI"]').click();
  await page.getByLabel("Question", { exact: true }).fill("Explain how FuelWatch works.");
  await page.getByLabel("Send question").click();
  await expect(page.locator(".reply")).toContainText("OpenStreetMap");
  await expect(page.locator(".chatSuggestions.followUp .chatChip")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('header [aria-label="Toggle theme"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  if (info.project.name === "chrome") {
    await page.setViewportSize({ width: 1280, height: 880 });
    await page.goto("/");
    await page.waitForTimeout(600);
    await page.screenshot({ path: "outputs/light.png" });
    for (const id of ["projects", "milo", "certifications", "contact"]) {
      await page.locator("#" + id).scrollIntoViewIfNeeded();
      await page.evaluate(
        (id) => document.getElementById(id)?.scrollIntoView(),
        id,
      );
      await page.waitForTimeout(300);
      await page.screenshot({ path: "outputs/" + id + ".png" });
    }
  }
  expect(errors).toEqual([]);
});
test("Accessibility", async ({ page }, info) => {
  test.skip(info.project.name !== "chrome");
  await page.goto("/");
  for (const n of [0, 1]) {
    if (n) await page.locator('header [aria-label="Toggle theme"]').click();
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const violations = results.violations.map((v) => [
      v.id,
      v.nodes.length,
      v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
    ]);
    if (violations.length) console.log(JSON.stringify(violations));
    expect.soft(violations.length).toEqual(0);
  }
});
