// Exercise each view at common device widths and at either side of layout changes.
import { showTeacherSignup } from "./demo-signup.mjs";
import { demoLabels } from "./demo-labels.mjs";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { chromium, firefox, webkit } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const app = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const engine = process.env.PLAYWRIGHT_BROWSER || "chromium";
const browsers = { chromium, webkit, firefox };
assert(Object.hasOwn(browsers, engine), "Use chromium, webkit or firefox for PLAYWRIGHT_BROWSER");
// Keep temporary Firefox tests separate from the macOS user's application data.
// https://bugzilla.mozilla.org/show_bug.cgi?id=2068208
const isolateFirefox = engine === "firefox" && process.platform === "darwin";
const scratch = isolateFirefox ? mkdtempSync(resolve(tmpdir(), "bandwise-layout-")) : undefined;
let browser;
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
const enlargedScales = [125, 150, 200];
let headers = 0;
let layouts = 0;
let enlarged = 0;
try {
  const launch = { headless: true };
  if (engine === "chromium") {
    launch.channel =
      process.env.PLAYWRIGHT_CHANNEL ||
      (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined);
  }
  if (scratch) {
    const cache = resolve(scratch, "cache");
    mkdirSync(cache);
    launch.env = { ...process.env, MOZ_APP_DATA: scratch, MOZ_LOCAL_APP_DATA: cache };
  }
  browser = await browsers[engine].launch(launch);
  for (const zh of [false, true]) {
    const l = demoLabels(zh);
    const context = await browser.newContext({
      locale: zh ? "zh-CN" : "en-US",
      offline: true,
      viewport: { width: 320, height: 568 },
      timezoneId: "Asia/Kolkata",
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: engine !== "firefox",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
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
            ".impact-picker button,.weekly-presets button,.chosen-hours button,.review-author .button,.registration-result .button,.teaching-extras>summary,.custom-bio>summary,.manage-replies>.text-link,.assessment-link,.try-solo,.solo-review label,.solo-exercise .button,.criterion-sources a,.quick-round .practice-options button,.coach-picks button,.profile-toggle,.demo-quick,.progress button,.lab-cases button b, .tour-header nav a, .case-picker button, .quiz-nav button, .mark-task, .page-heading button,.plan-navigation button,.teach-days button,.teach-hours button,.desk-tools button,.days-off button,.hours-row button,.booking-kind button b,.lab-options button,.demo-goals strong,.reply-skills button,.teacher-reply button,.choice-confirm button,.example-method button,.reply-profile,.reply-tools button,.hero-actions .button,.demo-options button,.open-all-dates,.date-row,.dates-zones button,.course-dates summary,.draft-choices button,.booking-bottom .button,.outline-toggle,.session-outline li b,.lesson-preview summary,.lab-week-check li",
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
      for (const width of [320, 390, 800]) {
        await page.setViewportSize({ width, height: 740 });
        const problems = await page.evaluate(async (scales) => {
          await document.fonts.ready;
          const root = document.documentElement;
          const panel = document.querySelector("dialog[open]") ?? document.body;
          const boxes = [
            panel,
            ...panel.querySelectorAll(
              ".custom-bio,.weekly-presets,.impact-test,.review-author,.style-sources,.registration-card,.application-summary,.anonymous-reply,.chosen-hours,.manage-replies,.assessment-guide,.criterion-card,.solo-exercise,.solo-review,.solo-review label,.first-lesson-check,.quick-round,.quick-round .practice-options button,.coach-picks button,.profile-summary,.profile-evidence,.demo-quick,.plan-navigation,.demo-bands,.path-table,.path-table tbody tr,.lab-week-check,.lab-week-check li,.lesson-note,.booking-kind,.date-row,.session-outline,.outline-toggle,.dates-dialog,.dialog-bottom,.dialog-bar,.days-filter,.days-off,.date-alternative,.course-dates,.draft-choices,.demo-options,.lab-cases,.booking-bottom .row,.hours-row,.date-picker,.time-options",
            ),
          ];
          const errors = [];
          for (const scale of scales) {
            root.style.fontSize = scale + "%";
            for (const el of boxes) {
              if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
                errors.push({
                  scale,
                  box: el.className || el.tagName,
                  excess: el.scrollWidth - el.clientWidth,
                });
            }
          }
          root.style.removeProperty("font-size");
          return errors;
        }, enlargedScales);
        enlarged += enlargedScales.length;
        if (problems.length) issues.push({ zh, view, width, problems });
      }
      await page.setViewportSize({ width: 320, height: 568 });
    }
    await page.goto(app + "#home");
    await page.locator("#feedback").waitFor();
    await audit("home-comparison");
    await click("I prefer B");
    await page.locator(".try-transfer summary").click();
    await page.locator(".try-transfer button").last().click();
    await audit("home-reveal");
    await page.goto(app + "#quiz");
    await click(/IELTS Academic/);
    await audit("step1");
    for (let i = 2; i <= 5; i++) {
      await click("Continue");
      if (i === 3) await click(/Speaking/);
      if (i === 4) {
        await audit("quick-question");
        await page.locator(".quick-round .assessment-link").click();
        await audit("research-guide");
        await page.keyboard.press("Escape");
        await page.locator(".quick-round .practice-options button").first().click();
        await audit("quick-feedback");
        await click("Next question");
        await page.locator(".quick-round .practice-options button").last().click();
        await audit("quick-follow-up");
        await click("Compare styles");
        await page.locator(".coach-picks button").last().click();
        await audit("quick-style");
        await click("Use this style");
      }
      await audit("step" + i);
    }
    await page.getByText(l("Set exact price limits")).click();
    await page.getByLabel(l("Whole course")).fill("90");
    await click("See my matches");
    await page.locator(".no-match").waitFor();
    await audit("low-budget");
    await click("See the evidence");
    await audit("no-match-profile");
    await page.goto(app + "#demo");
    await page.locator(".demo-intro").waitFor();
    await audit("intro");
    await page.locator(".demo-quick").click();
    await page.locator(".quick-round .practice-options button").first().click();
    await click("Next question");
    await page.locator(".quick-round .practice-options button").nth(1).click();
    await click("Compare styles");
    await page.locator(".coach-picks button").nth(1).click();
    await click("See my matches");
    await audit("coaching-profile");
    await page.locator(".profile-signal .try-solo").click();
    await audit("solo-task");
    await page.locator(".solo-exercise .primary").click();
    await page.locator(".solo-review input").first().check();
    await page.locator(".solo-why").click();
    await audit("solo-review");
    await page.keyboard.press("Escape");
    await click("See the evidence");
    await page.locator(".profile-observation summary").first().click();
    await page.locator(".profile-evidence .style-sources summary").click();
    await audit("coaching-evidence");
    await page.reload();
    await page.locator(".demo-intro").waitFor();
    await click("Try a blind comparison");
    await audit("compare-replies");
    await click("I prefer B");
    await audit("compare-prices");
    await click("Keep current results");
    await click("See Maya’s matches");
    await audit("plan");

    // A collapsed week can still give its hidden children a nonzero rectangle.
    // Check the printed date sits inside the week, below its summary.
    await page.setViewportSize({ width: 794, height: 1123 });
    await page.emulateMedia({ media: "print" });
    const datesOnPaper = await page.locator(".week .possible-time").evaluateAll(
      (dates) =>
        dates.filter((date) => {
          const week = date.closest("details");
          const box = date.getBoundingClientRect();
          return (
            date.checkVisibility() &&
            box.height > 0 &&
            box.top >= week.querySelector("summary").getBoundingClientRect().bottom - 1 &&
            box.bottom <= week.getBoundingClientRect().bottom + 1
          );
        }).length,
    );
    assert.equal(datesOnPaper, 12, "The printable plan should show all twelve proposed dates");
    assert.ok(await page.locator(".top-match .quote").isVisible(), "The printed plan needs its price");
    await page.emulateMedia({ media: "screen" });
    await page.setViewportSize({ width: 320, height: 568 });

    await page.locator(".plan-dates-link").press("Enter");
    await page.locator(".dates-dialog time").first().waitFor();
    await audit("proposed-dates");
    await click("Teacher time");
    await audit("other-clock");
    await page.keyboard.press("Escape");
    await page.locator(".plan-dates-link:focus").waitFor();
    await click("Help me choose");
    await click(/Mock interviews/);
    await audit("decision");
    await page.keyboard.press("Escape");
    await click("Try booking with Ellie");
    await audit("time");
    await page.locator(".lesson-preview summary").click();
    await audit("first-lesson-preview");
    await page.locator("dialog .course-dates summary").click();
    await page.locator("dialog .date-row").first().waitFor();
    await audit("schedule-picker");
    await click("Review booking");
    await page.locator("dialog .course-dates summary").click();
    await page.locator("dialog .date-row").first().waitFor();
    await audit("schedule-review");
    await page.locator("dialog .course-dates summary").click();
    await click(/Note to your teacher/);
    await audit("note-options");
    await click("Chinese draft");
    await audit("student-draft");
    await page.locator("dialog textarea").fill("我想练习用例子支持论点。");
    await audit("student-note");
    await click("Confirm demo");
    await click("See the teacher side");
    await page.locator(".desk-inbox").waitFor();
    await audit("teacher-inbox");
    await page.locator(".reservation .course-dates summary").click();
    await page.locator(".reservation .date-row").first().waitFor();
    await audit("teacher-calendar");
    await page.locator(".reservation .course-dates summary").click();
    await page.locator(".learning-brief summary").click();
    await click("Suggested 50-minute lesson");
    await audit("teacher-lesson");
    await page.locator(".learning-brief summary").click();
    await click("Edit availability");
    await page.locator("dialog .days-off summary").click();
    await audit("edit-hours");
    const days = page.locator("dialog .days-off");
    await days.locator("select").selectOption("lessons");
    await days.locator("button").nth(8).click();
    await audit("later-day-off");
    await click("Save hours");
    await page.locator(".reservation .review-dates summary").click();
    await page.locator(".date-alternative").waitFor();
    await audit("proposed-replacement");
    await page.locator(".reservation .review-dates summary").click();
    await click("Accept request");
    await click(/Preparation for the student/);
    await click("English draft");
    await audit("teacher-draft");
    await page.locator(".decision-confirm textarea").fill("Bring a paragraph with examples.");
    await audit("teacher-reply");
    await click("Confirm lesson");
    await click("Preview application");
    await audit("application-profile");
    await click("Continue");
    await audit("application-teaching");
    await page.locator(".example-editor>summary").click();
    await page.locator("#example-Writing>summary").click();
    await audit("example-editor");
    await click("Continue");
    await audit("application-hours");
    await page.getByLabel(l("Set hours for")).selectOption("6");
    await click("8 am");
    await audit("application-saturday");
    await page.getByRole("link", { name: l("Student"), exact: true }).click();
    await page.locator(".demo-request .status-accepted").waitFor();
    await audit("booked");
    await page.locator("#lessons .course-dates summary").click();
    await page.locator("#lessons .date-row").first().waitFor();
    await audit("saved-dates");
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
      if (name === "Weekly schedule") {
        await click("Week 5 off");
        await page.locator(".lab-week-check .falls-short").waitFor();
        await audit("week-five");
      }
    }
    await page.goto(app + "#teachers");
    await page.locator(".teacher-card").first().waitFor();
    await audit("directory");
    await click("Compare teachers");
    await page.locator(".pair-examples>summary").click();
    await audit("directory-comparison");
    await page.goto(app + "?lang=" + (zh ? "zh" : "en") + "&replay=proposal#teach");
    await page.locator(".teacher-ctas").waitFor();
    await page.locator(".join-panel .style-sources>summary").click();
    await audit("teacher-entry");
    await page.locator(".teacher-ctas [href='#apply-demo']").click();
    await showTeacherSignup(page, zh, (view) => audit(view));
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
    engine,
    layouts +
      " layouts, " +
      enlarged +
      " enlarged text checks and " +
      headers +
      " header checks across English and Chinese",
    issues.length + " issues",
  );
  if (issues.length) console.error(JSON.stringify(issues, null, 2));
  assert.equal(issues.length, 0);
} finally {
  await browser?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
}
