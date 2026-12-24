import { test, expect } from "@playwright/test";
test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});
test("printed pages, private microphone animation, keyboard and labels", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "chrome");
  await page.goto("/");
  await page.locator(".resumeBtn").click();
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll<HTMLImageElement>(".print img")).every(
      (i) => i.complete && i.naturalWidth,
    ),
  );
  const pdf = await page.pdf({ format: "Letter" });
  expect(pdf.toString("latin1").split("/Type /Page\n").length - 1).toBe(2);
  await page.keyboard.press("Escape");
  await page.locator(".meter button").click();
  await expect(page.locator(".meter")).toHaveAttribute(
    "style",
    /--volume: 0\.[1-9]/,
  );
  await page.locator(".meter button").click();
  await page.locator(".demoMilo button").last().click();
  await expect(page.locator(".history")).toBeVisible();
  await page.keyboard.press("Escape");
  for (const summary of await page.locator("details summary").all()) {
    if (
      !(await summary
        .locator("..")
        .evaluate((node) => node.hasAttribute("open")))
    )
      await summary.click();
    await expect(summary.locator("..")).toHaveAttribute("open", "");
  }
  for (const button of await page.locator("#skills .chips button").all()) {
    await button.click();
    await expect(page.locator("dialog strong").first()).toHaveText(
      await button.innerText(),
    );
    await page.keyboard.press("Escape");
  }
  for (const [i, n] of [8, 2, 5, 5, 2, 3, 3, 1].entries()) {
    await page.locator("#projects .chips button").nth(i).click();
    await expect(page.locator(".showcase")).toHaveCount(n);
  }
});
