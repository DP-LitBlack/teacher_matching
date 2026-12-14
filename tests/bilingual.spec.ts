import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
const file = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const toggle = (p: Page) => p.locator("header .language-switch").click();
const inDialog = (p: Page) => p.locator("dialog[open] .language-switch").click();
async function audit(p: Page) {
  const report = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    report.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
}
async function fits(p: Page) {
  await expect
    .poll(() =>
      p.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll("dialog[open]")].every(
          (el) => el.scrollWidth <= el.clientWidth + 1,
        ),
      ),
    )
    .toBe(true);
}
test("a missing teacher screen offers a bilingual retry and reloads the same view", async ({ page }) => {
  await page.goto("/?lang=en", { waitUntil: "networkidle" });
  // Simulate losing the connection after the homepage has already loaded.
  const scripts = "**/*.js";
  await page.route(scripts, (route) => route.abort("internetdisconnected"));
  await page.evaluate(() => {
    window.location.hash = "teacher-demo";
  });
  const error = page.locator("main [role=alert]");
  await expect(error).toContainText("Check your connection");
  await toggle(page);
  await expect(error).toContainText("请检查网络连接");
  await page.unroute(scripts);
  await button(page, "重新加载").click();
  await expect(page.locator(".teacher-demo-head")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page).toHaveURL(/lang=zh#teacher-demo$/);
});

test.describe("Bilingual marketplace", () => {
  test.use({ locale: "zh-CN", timezoneId: "Asia/Shanghai", reducedMotion: "reduce" });
  test("browser choice, explicit links and remembered language survive refresh and quiz edits", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(page).toHaveTitle(/雅思老师/);
    await expect(page.locator("meta[name=description]").first()).toHaveAttribute("content", /雅思/);
    await audit(page);
    await page.getByRole("link", { name: "开始匹配", exact: true }).first().click();
    await button(page, /雅思学术类/).click();
    await button(page, "下一步").click();
    await page.getByLabel("当前总分", { exact: true }).selectOption("5.5");
    await page.getByLabel("目标总分", { exact: true }).selectOption("7.5");
    await toggle(page);
    await expect(page.getByLabel("Current band", { exact: true })).toHaveValue("5.5");
    await button(page, "Continue").click();
    await button(page, /Writing/).click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(button(page, /Writing/)).toHaveAttribute("aria-pressed", "true");
    await toggle(page);
    await expect(button(page, /写作/)).toHaveAttribute("aria-pressed", "true");
    await button(page, "下一步").click();
    await button(page, "跳过练习").click();
    await button(page, "8 周").click();
    await button(page, "2 节").click();
    await button(page, "下一步").click();
    await button(page, "≤ $35").click();
    await button(page, "查看匹配结果").click();
    await expect(page.locator(".top-match")).toBeVisible();
    const plan = () => page.evaluate(() => localStorage.getItem("bw.plan"));
    const saved = await plan();
    expect(JSON.parse(saved!)).toMatchObject({
      current: 5.5,
      target: 7.5,
      focus: ["Writing"],
      exam: "Academic",
      zone: "Asia/Shanghai",
    });
    await toggle(page);
    await expect(page.locator(".top-match")).toBeVisible();
    expect(await plan()).toBe(saved);
    await page.goto("/?lang=zh-CN#plan");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await toggle(page);
    await expect(page).toHaveURL(/lang=en#plan/);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(await plan()).toBe(saved);
    expect(errors).toEqual([]);
  });
  for (const width of [320, 390, 768, 1120, 1440]) {
    test(
      "spoken-language filtering and a bilingual profile at " + width + "px",
      async ({ page, context }) => {
        await context.setOffline(true);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(file);
        await page.locator(".hero").waitFor();
        await page.evaluate(() => document.fonts.ready);
        await fits(page);
        expect(
          await page
            .locator(".hero p")
            .first()
            .evaluate((el) => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))),
        ).toBe(2);
        await page.goto(file + "#teachers");
        const cards = page.locator(".teacher-card");
        const search = page.locator("input[type=search]");
        const spoken = page.locator(".spoken-filter select");
        await expect(cards).toHaveCount(8);
        await spoken.selectOption("Mandarin");
        await expect(cards).toHaveCount(1);
        await expect(cards).toContainText("Sophia Chen");
        await expect(cards).toContainText("英语、中文（普通话）");
        await fits(page);
        await search.fill("阅读");
        await expect(cards).toHaveCount(1);
        await toggle(page);
        await expect(spoken).toHaveValue("Mandarin");
        await expect(search).toHaveValue("阅读");
        await expect(cards).toContainText("English, Mandarin");
        await fits(page);
        await button(page, "Sophia Chen").click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toContainText("I work with university applicants");
        await inDialog(page);
        await expect(dialog).toContainText("长篇阅读");
        await fits(page);
        await page.keyboard.press("Escape");
        await expect(spoken).toHaveValue("Mandarin");
        await button(page, "清除筛选").click();
        await expect(cards).toHaveCount(8);
        for (const s of ["普通话", "Mandarin", "中文", "汉语"]) {
          await search.fill(s);
          await expect(cards).toHaveCount(1);
          await expect(cards).toContainText("Sophia Chen");
        }
        await search.fill("口语");
        await spoken.selectOption("Mandarin");
        await expect(cards).toHaveCount(0);
        await expect(page.getByText("暂无符合条件的老师")).toBeVisible();
        await fits(page);
      },
    );
  }
  for (const offline of [true, false])
    test(
      "change language during adaptive questions, progress and booking " +
        (offline ? "offline" : "online"),
      async ({ page, context }) => {
        const network: string[] = [],
          errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (r) => {
          if (r.method() !== "GET" || (offline && r.url().startsWith("http"))) network.push(r.url());
        });
        await context.setOffline(offline);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto((offline ? file : "/") + "?lang=zh#demo");
        await button(page, "查看 Maya 的匹配结果").click();
        const match = page.locator(".top-match");
        await expect(match).toContainText("Ellie Parker");
        await expect(match).toContainText("$384");
        if (!offline) await audit(page);
        await page.locator(".path-panel .check-link").click();
        const d = page.getByRole("dialog");
        await expect(d).toContainText("哪句话最能支撑这个论点？");
        const responses = d.locator(".practice-options button");
        await responses.nth(1).click();
        await expect(d).toContainText("答对了");
        const original = await responses.allInnerTexts();
        await inDialog(page);
        await expect(d).toContainText("That’s right");
        expect(await responses.allInnerTexts()).toEqual(original);
        await expect(responses.nth(1)).toHaveAttribute("aria-pressed", "true");
        await button(page, "Next question").click();
        await inDialog(page);
        await expect(d).toContainText("第 2 / 4 题");
        for (const [i, n] of [1, 0, 1].entries()) {
          await responses.nth(n).click();
          await button(page, i === 2 ? "查看结果" : "下一题").click();
        }
        await expect(d.locator(".check-compare")).toContainText("Daniel Brooks");
        await page.keyboard.press("Escape");
        const activity = page.locator(".mark-task input").first();
        await activity.check();
        await toggle(page);
        await expect(activity).toBeChecked();
        await expect(match).toContainText("Ellie Parker");
        await toggle(page);
        await expect(activity).toBeChecked();
        await button(page, "体验预约 Ellie 的课").click();
        const chosen = d.locator(".booking-suggest.chosen small");
        await expect(chosen).toContainText("GMT+8");
        const time = await chosen.innerText();
        await inDialog(page);
        await expect(d).toHaveAccessibleName("Choose your first lesson");
        await expect(d.getByRole("button", { name: /Full course/ })).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await button(page, "Review booking").click();
        await inDialog(page);
        await expect(d.locator(".booking-review")).toContainText(time);
        await expect(d).toContainText("写作强化课");
        if (!offline) await audit(page);
        await button(page, "确认演示预约").click();
        await button(page, "体验教师端").click();
        const request = page.locator(".reservation");
        await expect(request).toContainText(time);
        await expect(request).toContainText("12 节课 · $384 USD");
        await request.getByText("查看学情摘要").click();
        await expect(request).toContainText("议论文论证");
        await toggle(page);
        await expect(request).toContainText("Writing intensive");
        await expect(request).toContainText("Essay development");
        await button(page, "Accept request").click();
        await toggle(page);
        await button(page, "确认接受").click();
        await page.getByRole("link", { name: "学生端", exact: true }).click();
        await expect(page.locator(".demo-request .status-accepted")).toHaveText("已接受");
        await expect(page.locator(".demo-request")).toContainText(time);
        await fits(page);
        expect(network).toEqual([]);
        expect(errors).toEqual([]);
      },
    );
  test("language switching remains usable when browser storage is unavailable", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("Storage disabled", "SecurityError");
        },
      });
    });
    await page.goto("/?lang=en#teach");
    await expect(page.getByRole("heading", { name: "Let students see how you teach" })).toBeVisible();
    await toggle(page);
    await expect(page).toHaveURL(/lang=zh#teach/);
    await page.reload();
    await expect(page.getByRole("heading", { name: "让学生先看见你的教法" })).toBeVisible();
  });
});
test("the first HTML, title and sign-in handoff all honor the chosen language", async ({
  browser,
  request,
  page,
}) => {
  for (const [query, locale, saved, expected] of [
    ["/", "zh-CN,zh;q=0.9,en;q=0.8", "", "zh-CN"],
    ["/", "en-US,zh;q=0.5", "bw.language=zh", "zh-CN"],
    ["/?lang=zh", "en-US", "bw.language=en", "zh-CN"],
    ["/?lang=en", "zh-Hans", "bw.language=zh", "en"],
    ["/?lang=unknown", "fr;q=0.9,en-US;q=0.8,zh;q=0.5", "", "en"],
    ["/", "en;q=0.1,zh-Hans;q=0.8", "", "zh-CN"],
  ]) {
    const response = await request.get(query, { headers: { "accept-language": locale, cookie: saved } });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-language"]).toBe(expected);
    const source = await response.text();
    expect(source).toContain('lang="' + expected + '"');
    expect(source).toContain(expected === "en" ? "Find your IELTS teacher" : "找到适合你的雅思老师");
  }
  const disabled = await browser.newContext({ javaScriptEnabled: false, locale: "en-US" });
  try {
    const withoutJs = await disabled.newPage();
    await withoutJs.goto("http://127.0.0.1:4175/?lang=zh");
    await expect(withoutJs.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(withoutJs.locator("h1").first()).toContainText("雅思老师");
    await expect(withoutJs).toHaveTitle(/雅思老师/);
  } finally {
    await disabled.close();
  }
  await page.goto("/?lang=zh#teach");
  const url = await page.getByRole("link", { name: "登录并申请" }).getAttribute("href");
  expect(decodeURIComponent(url!)).toContain("return_to=/?lang=zh#teach");
  await toggle(page);
  expect((await page.context().cookies()).find((c) => c.name === "bw.language")?.value).toBe("en");
});
test("native teacher validation and the translated profile stay in sync with a live language change", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.goto(file + "?lang=zh#teacher-demo");
  await button(page, "体验入驻申请").click();
  await page.locator(".custom-bio>summary").click();
  const field = page.locator(".second-bio textarea");
  await field.fill("请补全");
  await button(page, "下一步").click();
  const message = () => field.evaluate((e: HTMLTextAreaElement) => e.validationMessage);
  await expect.poll(message).toContain("20 个字符");
  await toggle(page);
  await expect.poll(message).toContain("20 characters");
  const bio = "每次带一段自己的写作来练习。我会根据你的目标逐句点评，课后一起商定下一次的练习重点。";
  await field.fill(bio);
  await expect.poll(message).toBe("");
  await toggle(page);
  await expect(page.locator(".teach-preview")).toContainText(bio);
  await button(page, "下一步").click();
  await button(page, "下一步").click();
  await button(page, "预览资料").click();
  await expect(page.getByRole("dialog")).toContainText(bio);
  await inDialog(page);
  await expect(page.getByRole("dialog")).toContainText("Bring me an essay");
  await page.keyboard.press("Escape");
  await button(page, "Try submitting").click();
  await expect
    .poll(() => page.getByRole("checkbox").evaluate((el: HTMLInputElement) => el.validationMessage))
    .toContain("Check this box");
  await toggle(page);
  await page.getByRole("checkbox").check();
  await button(page, "模拟提交").click();
  await expect(page.getByText("模拟申请已完成")).toBeVisible();
});
