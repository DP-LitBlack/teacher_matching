// Exercise each view at common device widths and at either side of layout changes.
import { demoLabels } from "./demo-labels.mjs";
import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const app = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const browser = await chromium.launch({
  channel:
    process.env.PLAYWRIGHT_CHANNEL ||
    (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
  headless: true,
});
const issues = [];
const widths = [
  320, 340, 350, 351, 360, 375, 390, 405, 420, 520, 700, 741, 751, 768, 828, 950, 980, 1024, 1180, 1190,
  1280, 1366, 1600,
];

// Header controls change size with the reader’s text preference even when the
// viewport itself stays wide. Test the transitions between labels and icons.
const headerWidths = [
  320, 339, 350, 355, 356, 360, 375, 390, 391, 411, 430, 475, 501, 580, 660, 741, 760, 830, 851, 880,
  920, 921, 948, 970, 997, 1024, 1061, 1080, 1101, 1201, 1240, 1280, 1366, 1440, 1600, 1920,
];
const textScales = [100, 110, 125, 140, 150, 160, 175, 200];
let headers = 0;
let layouts = 0;
try {
  for (const zh of [false, true]) {
    const l = demoLabels(zh);
    const context = await browser.newContext({
      locale: zh ? "zh-CN" : "en-US",
      offline: true,
      viewport: { width: 320, height: 568 },
      timezoneId: "Asia/Kolkata",
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", (e) => issues.push(e.message));
    const click = (name) =>
      page
        .getByRole("button", { name: l(name), exact: typeof name === "string" })
        .first()
        .click();

    async function audit(view, sizes = widths) {
      for (const width of sizes) {
        const height = width === 320 ? 568 : width <= 375 ? 667 : width < 800 ? 844 : 720;
        await page.setViewportSize({ width, height });
        const msg = await page.evaluate(async () => {
          await document.fonts.ready;
          const offenses = [];
          const safe = document.querySelector("dialog[open]") ?? document.body;
          if (document.body.scrollWidth > innerWidth || safe.scrollWidth > safe.clientWidth + 1)
            offenses.push("width " + document.body.scrollWidth + "/" + innerWidth);
          for (const el of safe.querySelectorAll(
            ".progress button,.lab-cases button b, .tour-header nav a, .case-picker button, .quiz-nav button, .mark-task, .page-heading button,.plan-navigation button,.teach-days button,.teach-hours button,.desk-tools button,.days-off button,.hours-row button,.booking-kind button b,.lab-options button,.demo-goals strong",
          )) {
            if (!el.getClientRects().length) continue;
            const y = document.createRange();
            y.selectNodeContents(el);
            if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
              offenses.push(el.innerText + " text wider than box");
            if (el.closest(".progress")) {
              const text = [...el.childNodes].find((x) => x.nodeType === 3);
              if (text) {
                y.selectNodeContents(text);
                if (y.getClientRects().length > 1) offenses.push("label wrap " + text.nodeValue);
              }
            }
            const r = el.getBoundingClientRect();
            if (el.matches(".quiz-nav .primary") && r.bottom > innerHeight + 2)
              offenses.push("hidden Continue");
          }
          return offenses;
        });
        layouts++;
        if (msg.length) issues.push({ zh, view, width, msg });
        if (msg.length)
          await page.screenshot({
            path: resolve("test-results/layout-" + (zh ? "zh-" : "en-") + view + "-" + width + ".png"),
          });
      }
      await page.setViewportSize({ width: 320, height: 568 });
    }
    await page.goto(app + "#quiz");
    await click(/IELTS Academic/);
    await audit("step1");
    for (let i = 2; i <= 5; i++) {
      await click("Continue");
      if (i === 3) await click(/Speaking/);
      await audit("step" + i);
    }
    await page.getByText(l("Set exact price limits")).click();
    await page.getByLabel(l("Whole course")).fill("90");
    await click("See my matches");
    await page.locator(".no-match").waitFor();
    await audit("low-budget");
    await page.goto(app + "#demo");
    await click("See Maya’s matches");
    await audit("plan");
    await click("Help me choose");
    await click(/Mock interviews/);
    await audit("decision");
    await page.keyboard.press("Escape");
    await click("Try booking with Ellie");
    await audit("time");
    await click("Review booking");
    await click(/Note to your teacher/);
    await page.locator("dialog textarea").fill("我想练习用例子支持论点。");
    await audit("student-note");
    await click("Confirm demo");
    await click("See the teacher side");
    await page.locator(".desk-inbox").waitFor();
    await audit("teacher-inbox");
    await click("Edit availability");
    await page.locator("dialog .days-off summary").click();
    await audit("edit-hours");
    await page.keyboard.press("Escape");
    await click("Accept request");
    await click(/Preparation for the student/);
    await page.locator(".decision-confirm textarea").fill("Bring a paragraph with examples.");
    await audit("teacher-reply");
    await click("Confirm lesson");
    await click("Preview application");
    await audit("application-profile");
    await click("Continue");
    await audit("application-teaching");
    await click("Continue");
    await audit("application-hours");
    await page.getByLabel(l("Set hours for")).selectOption("6");
    await click("8 am");
    await audit("application-saturday");
    await page.getByRole("link", { name: l("Student"), exact: true }).click();
    await page.locator(".demo-request .status-accepted").waitFor();
    await audit("booked");
    await page.getByRole("link", { name: l("Match lab"), exact: true }).click();
    await page.locator(".lab-board").waitFor();
    await audit("lab");
    for (const name of [
      "Course budget",
      "Weekly schedule",
      "Teaching style",
      "Lesson feedback",
      "Skill check",
    ]) {
      await click(new RegExp(name));
      await audit(name, [320, 360, 390, 600, 748, 768, 1280]);
    }
    await page.goto(app + "#teachers");
    await page.locator(".teacher-card").first().waitFor();
    await audit("directory");
    for (const screen of ["teach", "demo"]) {
      await page.goto(app + "#" + screen);
      await page.locator(screen === "demo" ? ".demo-intro" : ".join-panel").waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      for (const width of headerWidths) {
        await page.setViewportSize({ width, height: 860 });
        const failures = await page.locator(".site-header").evaluate(async (header, scales) => {
          await document.fonts.ready;
          const problems = [];
          const root = document.documentElement;
          for (const scale of scales) {
            root.style.fontSize = scale + "%";
            const controls = Array.from(header.querySelectorAll("a,button,.tour-brand>span")).filter(
              (el) => el.offsetWidth > 0,
            );
            const clipped = controls.filter((el) => {
              const box = el.getBoundingClientRect();
              const center = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
              return (
                box.left < 0 ||
                box.right > innerWidth ||
                el.scrollWidth > el.clientWidth + 2 ||
                !el.contains(center)
              );
            });
            if (clipped.length || header.scrollWidth > innerWidth)
              problems.push({ scale, clipped: clipped.map((el) => el.className || el.innerText) });
          }
          root.style.removeProperty("font-size");
          return problems;
        }, textScales);
        headers += textScales.length;
        if (failures.length) issues.push({ zh, screen, width, failures });
      }
    }
    await context.close();
  }
  console.log(
    layouts + " layouts and " + headers + " header checks across English and Chinese",
    issues.length + " issues",
  );
  if (issues.length) console.error(issues);
  assert.equal(issues.length, 0);
} finally {
  await browser.close();
}
