import { test, expect } from "@playwright/test";
import { projects } from "../src/data/projects";
import { questions } from "../src/data/knowledge";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    document.querySelector(".clock")?.textContent?.includes("M IST"),
  );
});
test("intro, skip and session persistence", async ({ page }) => {
  await page.evaluate(() => sessionStorage.removeItem("skIntro"));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.getByText("Skip intro").click();
  await expect(page.locator(".intro")).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(600);
  await expect(page.locator(".intro")).toHaveCount(0);
  await page.locator(".motion").click();
  await expect(page.locator(".motion")).toHaveAttribute(
    "aria-label",
    "Play motion",
  );
  await page.locator('[aria-label="Enable sound"]').click();
  await page.locator('[aria-label="Mute sound"]').click();
  await expect(page.locator(".portrait img")).toBeVisible();
  await page.evaluate(() => sessionStorage.removeItem("skIntro"));
  await page.reload();
  await expect(page.locator(".intro")).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  await expect(page.locator("[inert]")).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForFunction(() => window.scrollY > 0);
});
test("projects, previews, architecture, filters and recruiter view", async ({
  page,
}) => {
  await page.getByText("Change stop →").click();
  await expect(page.getByText("West · Low fuel")).toBeVisible();
  await page.getByText("Start focus").click();
  await expect(page.locator(".dial")).toHaveText("24:59");
  await page.getByLabel("Reset timer").click();
  await page.getByText("Try another question").click();
  await expect(page.locator(".messages strong")).toHaveText("What is an API?");
  await page.locator(".editor button").getByText("Aggressive").click();
  await expect(page.getByText("20% retained · 2:00")).toBeVisible();
  await page.getByLabel("Custom retention").press("ArrowRight");
  await expect(page.getByText("21% retained · 2:06")).toBeVisible();
  await page.locator(".editor button").getByText("Review").click();
  await expect(
    page.getByText("Submit a GitHub pull request", { exact: false }),
  ).toBeVisible();
  await page
    .locator("#projects .chips button", { hasText: "Research" })
    .click();
  await expect(page.locator(".showcase")).toHaveCount(1);
  await page.locator(".showcase a").first().click();
  for (const p of projects) {
    await page.goto("/projects/" + p.id);
    await expect(page.locator("h1")).toHaveText(p.name);
    await page.locator(".diagram button").last().click();
    await expect(page.locator(".diagram p")).toHaveText(p.flow.at(-1)![1]);
    await expect(
      page.getByText("Next project", { exact: false }),
    ).toBeVisible();
  }
  await page.goto("/recruiter");
  await expect(page.locator("h1")).toHaveText("Subramanian K");
  await expect(page.locator('a[href^="/projects"]')).toHaveCount(8);
});
test("palette, terminal, PDF, learning and credentials", async ({ page }) => {
  await page.keyboard.press("Control+k");
  await page.getByText("Developer Mode", { exact: true }).last().click();
  const cmd = page.getByRole("textbox", { name: "Command", exact: true });
  for (const c of [
    "whoami",
    "skills",
    "clear",
    "projects",
    "unknown",
    "resume",
  ]) {
    await cmd.fill(c);
    await cmd.press("Enter");
  }
  await page.getByLabel("Next page").click();
  await expect(page.locator(".reader img")).toHaveAttribute(
    "src",
    "/resume/2.webp",
  );
  await page.getByLabel("Zoom in").click();
  await page.getByLabel("Full screen").click();
  await expect(page.locator(".pdf")).toHaveClass(/full/);
  const dl = page.waitForEvent("download");
  await page.getByLabel("Download PDF").click();
  expect((await dl).suggestedFilename()).toBe("Subramanian_K.pdf");
  await page.keyboard.press("Escape");
  await page.locator("#skills button").first().click();
  await expect(page.locator("dialog")).toContainText("FocusOS");
  await page.keyboard.press("Escape");
  for (const [i, c] of [6, 3, 2, 1, 0, 0, 0].entries()) {
    await page.locator("#certifications .chips button").nth(i).click();
    await expect(page.locator(".cert")).toHaveCount(c);
  }
  await page.locator("#certifications .chips button").first().click();
  for (const card of await page.locator(".cert").all()) {
    await card.click();
    const href = await page.locator("dialog a").last().getAttribute("href");
    expect((await page.request.get(href!)).ok()).toBeTruthy();
    await expect(page.locator("dialog a").first()).toHaveAttribute(
      "href",
      /^https:\/\//,
    );
    await page.keyboard.press("Escape");
  }
  await expect(page.locator("#github, .heat")).toHaveCount(0);
  await expect(page.locator("#certifications + #lab")).toHaveCount(1);
  await expect(
    page.locator('#contact a[href="https://github.com/subramanian-sk22"]'),
  ).toBeVisible();
});
test("SK Personal AI questions, fallback and clear", async ({ page }, info) => {
  if (info.project.name !== "chrome")
    await page.route("**/api/chat", (r) => r.abort());
  await page.locator(".ask").click();
  for (const q of questions) {
    await page.getByRole("button", { name: q, exact: true }).click();
    await expect(page.locator(".reply")).not.toContainText("Thinking…");
    await expect(page.locator(".reply")).not.toContainText(
      "not currently available",
    );
    await expect(page.locator(".reply")).toContainText(
      /(AI|Subramanian|OpenStreetMap|Hushh|gmail|Python)/,
    );
    await expect(page.locator(".chatSuggestions.followUp .chatChip")).toHaveCount(4);
    await page.getByLabel("New conversation").click();
  }
  await page.route("**/api/chat", (route) => route.abort());
  await page
    .getByLabel("Question", { exact: true })
    .fill("How can I contact him?");
  await page.getByLabel("Send question").click();
  await expect(page.locator(".reply")).toContainText("gmail.com");
  await expect(page.locator(".chatSuggestions.followUp .chatChip")).toHaveCount(4);
});
test("contact validation and delivery states using a simulated provider", async ({
  page,
}) => {
  const form = page.locator(".contactForm");
  await form.locator("button").click();
  await expect(form.locator(":invalid").first()).toBeVisible();
  await form.locator("[name=name]").fill("Portfolio Test");
  await form.locator("[name=email]").fill("test@example.com");
  await form.locator("select").selectOption({ index: 1 });
  await form.locator("textarea").fill("Local test of the portfolio form.");
  await page.route("**/api/contact*", (r) =>
    r.fulfill({ status: 503, json: { error: "No provider configured" } }),
  );
  await form.locator("button").click();
  await expect(form.getByText("Open in email app")).toBeVisible();
  await page.route("**/api/contact*", (r) =>
    r.fulfill({
      json:
        r.request().method() === "POST"
          ? { id: "test", token: "test" }
          : { delivered: true },
    }),
  );
  await form.locator("button").click();
  await expect(form).toContainText("Delivery confirmation", {
    ignoreCase: true,
  });
  await expect(form).toContainText("Your message has been received");
});
test("server validation, privacy, activity and SEO", async ({ request }) => {
  for (const path of [
    "/sitemap.xml",
    "/robots.txt",
    "/resume/Subramanian_K.pdf",
    "/api/github",
  ])
    expect((await request.get(path)).ok()).toBeTruthy();
  for (const path of ["/api/chat", "/api/contact"])
    expect((await request.post(path, { data: {} })).status()).toBe(400);
  expect((await request.get("/not-a-real-link")).status()).toBe(404);
  expect((await request.get("/.env")).status()).toBe(404);
});
