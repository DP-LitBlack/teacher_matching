// Create a presentation from the offline app and synthetic evaluation. No database,
// environment file, contact details, or application source enter this archive.
import { showTeacherSignup } from "./demo-signup.mjs";
import { demoLabels } from "./demo-labels.mjs";
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "outputs");
const directory = resolve(out, "Preview");
const entry = "Bandwise-Demo.html";
const bundle = [entry, "Matching-evaluation.json"];
const pageUrl = pathToFileURL(resolve(out, entry));
pageUrl.searchParams.set("replay", "proposal");
const browser = await chromium.launch({
  headless: true,
  channel:
    process.env.PLAYWRIGHT_CHANNEL ||
    (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
});
mkdirSync(directory, { recursive: true });
try {
  for (const zh of [false, true]) {
    const list = [];
    const l = demoLabels(zh);
    const locale = zh ? ".zh" : "";
    const guide = "Presenter-Guide" + locale + ".html";
    const review = "Matching-Review" + locale + ".html";
    const context = await browser.newContext({
      locale: zh ? "zh-CN" : "en-US",
      offline: true,
      viewport: { width: 1440, height: 968 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      timezoneId: "Asia/Singapore",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push("Unexpected network request");
    });
    page.setDefaultTimeout(6000);
    const capture = async (name) => {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(document.images)
            .filter((img) => img.loading !== "lazy")
            .map((img) => img.decode()),
        );
      });
      const file = "Preview/" + (zh ? "zh-" : "") + name + ".png";
      await page.screenshot({ path: resolve(out, file), animations: "disabled" });
      list.push(file);
    };
    const choose = (name) => page.getByRole("button", { name: l(name), exact: true }).click();
    await page.goto(pageUrl.href);
    await page.locator(".hero").waitFor();
    await capture("01-Home");
    await choose("Compare feedback");
    await page.setViewportSize({
      width: 1440,
      height: await page.locator("#feedback").evaluate((el) => el.offsetHeight),
    });
    await page.locator("#feedback").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await capture("23-Feedback-comparison");
    const dismiss = async () => {
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({ state: "detached" });
    };
    await page.getByRole("link", { name: l("Explore the match lab") }).click();
    await page.locator(".lab-result.changed").waitFor();
    await page.setViewportSize({ width: 1440, height: 1030 });
    await capture("07-Match-lab");
    await page.getByRole("button", { name: l(/Weekly schedule/) }).click();
    await choose("Week 5 off");
    await page.locator(".lab-week-check .falls-short").waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("35-Week-five");
    await page.getByRole("button", { name: l(/Section scores/) }).click();
    await choose("Reading 5.0");
    await choose("Explore this plan");
    await page.locator(".try-focus").click();
    await page.getByLabel(l("Practice topic")).selectOption("headings");
    await page.getByText("Sophia Chen", { exact: false }).first().waitFor();
    await capture("08-Focused-lesson");
    await dismiss();
    await choose("Exit demo");
    await page
      .getByRole("link", { name: l("Try demo") })
      .first()
      .click();
    await page.locator(".demo-intro").waitFor();
    await page.setViewportSize({ width: 1440, height: 1060 });
    await capture("27-Student-demo");
    await page.locator(".demo-quick").click();
    await page.locator(".quick-round .practice-options button").first().click();
    await page.locator(".practice-feedback").waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("36-Why-that-answer");
    await page.locator(".quick-round .assessment-link").click();
    await page.locator(".criterion-card").waitFor();
    await capture("39-What-this-checks");
    await dismiss();
    await choose("Next question");
    await page.locator(".quick-round .practice-options button").first().click();
    await choose("Compare styles");
    await page.locator(".coach-picks button").nth(1).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("37-Choose-coaching");
    await choose("See my matches");
    await choose("See the evidence");
    if ((await page.locator(".top-match h3").textContent()) !== "Daniel Brooks")
      throw new Error("The guided quick round changed");
    await page.setViewportSize({ width: 1440, height: 1060 });
    await page
      .locator(".coaching-profile")
      .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 75));
    await capture("38-Coaching-profile");
    await page.locator(".profile-signal .try-solo").click();
    await page
      .locator(".solo-exercise textarea")
      .fill(
        "With the gym open, teenagers without a safe park nearby can play basketball there on Saturdays.",
      );
    await page.locator(".solo-exercise .primary").click();
    await page.locator(".solo-review input").first().check();
    await page.locator(".solo-review input").last().check();
    await page.locator("dialog").evaluate((el) => (el.scrollTop = 0));
    await capture("40-Independent-practice");
    await dismiss();
    await page.reload();
    await page.locator(".demo-intro").waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await choose("Try a blind comparison");
    await choose("I prefer B");
    await page.locator(".choice-impact").waitFor();
    await page.setViewportSize({ width: 1440, height: 1020 });
    await page.locator("dialog").evaluate((el) => (el.scrollTop = 0));
    await capture("24-Price-preview");
    await page.setViewportSize({ width: 390, height: 940 });
    await page.locator(".reply-reveal").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await capture("25-Mobile-choice");
    await page.setViewportSize({ width: 1440, height: 1120 });
    await choose("Apply to my matches");
    await page.locator(".undo-plan").waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("28-Updated-match");
    await choose("Undo change");
    await page.locator(".undo-plan").waitFor({ state: "detached" });
    await page.locator(".top-match").waitFor();
    await page.setViewportSize({ width: 1440, height: 1120 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("02-Study-plan");
    await page.locator(".plan-dates-link").click();
    await page.locator(".dates-dialog .date-row").last().waitFor();
    await capture("29-Course-calendar");
    await dismiss();
    await choose("Help me choose");
    await page.getByRole("button", { name: l(/Mock interviews/) }).click();
    await page.locator(".decision-pair").waitFor();
    await capture("13-Help-me-choose");
    await choose("Keep my match");
    await choose("Compare teachers");
    await page.locator(".comparison-reason").waitFor();
    await capture("09-Compare-teachers");
    await choose("Back to plan");
    await choose("Compare course options");
    await page.locator(".course-choice").first().click();
    await capture("10-Course-options");
    await choose("Keep my plan");
    await page.locator(".path-panel .check-link").click();
    await page.locator(".diagnostic").waitFor();
    await capture("11-Adaptive-check");
    for (const [i, n] of [1, 1, 0, 1].entries()) {
      await page.locator(".diagnostic .practice-options button").nth(n).click();
      await choose(i === 3 ? "Review results" : "Next question");
    }
    await page.locator(".check-compare").waitFor();
    await capture("12-Check-results");
    await dismiss();
    await page.setViewportSize({ width: 1440, height: 968 });
    await choose("Try a 30-second exercise");
    await page.getByRole("button", { name: /Cycling doubled/ }).click();
    await page.locator(".practice-feedback").waitFor();
    await capture("03-Sample-feedback");
    await choose("Back to plan");
    await page.locator(".mark-task input").first().check();
    await page.locator(".mark-task input").nth(1).check();
    await page.setViewportSize({ width: 1440, height: 1130 });
    await page.locator(".roadmap").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("14-Practice-tracker");
    await choose("Update scores after practice");
    await page.getByLabel(l("Writing last score")).selectOption("6");
    await page.locator(".score-checkpoint").waitFor();
    await capture("15-After-practice");
    await dismiss();
    await choose("Try booking with Ellie");
    await page.locator(".booking-kind").waitFor();
    await capture("04-Choose-a-lesson");
    await page.locator(".lesson-preview summary").click();
    await page.locator(".session-outline").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("30-Lesson-outline");
    await choose("Review booking");
    await page.getByRole("button", { name: l(/Note to your teacher/) }).click();
    await page
      .locator("dialog textarea")
      .fill(
        zh
          ? "我在写作时常常想不到合适的例子来支持自己的观点。"
          : "I struggle to choose examples that support my argument.",
      );
    await page.locator("dialog h2").evaluate((el) => {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      el.blur();
    });
    await capture("17-Student-note");
    await choose("Confirm demo");
    await choose("See the teacher side");
    await page.locator(".teacher-demo-head").waitFor();
    await page.getByText(l("View learning brief")).click();
    await page.setViewportSize({ width: 1440, height: 1240 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("05-Teacher-view");
    await page.getByText(l("View learning brief")).click();
    await page.locator(".reservation .course-dates summary").click();
    await page.locator(".reservation .date-row").first().waitFor();
    await page
      .locator(".reservation .course-dates")
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("31-Teacher-schedule");
    await page.locator(".reservation .course-dates summary").click();
    await choose("Accept request");
    await page.getByRole("button", { name: l(/Preparation for the student/) }).click();
    await choose(zh ? "Chinese draft" : "English draft");
    await page.locator(".decision-confirm .inserted").waitFor();
    await page.locator(".decision-confirm textarea").blur();
    await page.locator(".decision-confirm").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("32-Preparation-draft");
    await page
      .locator(".decision-confirm textarea")
      .fill(
        zh
          ? "请带一篇近期写的议论文，标出你最想修改的一段。"
          : "Bring a recent essay and highlight one paragraph you’d like to improve.",
      );
    await page.locator(".decision-confirm textarea").blur();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("18-Teacher-reply");
    await choose("Confirm lesson");
    await page.getByRole("link", { name: l("See student update") }).click();
    await page.locator("#lessons .preparation").waitFor();
    await page.setViewportSize({ width: 1440, height: 865 });
    await capture("19-Student-update");
    await page.locator("#lessons .warm-up").click();
    await page.locator(".practice-options button").nth(1).click();
    await page.locator(".practice-feedback").waitFor();
    await capture("20-Lesson-warm-up");
    await dismiss();
    await page.goto(pageUrl.href + "#teacher-demo");
    await choose("Edit availability");
    await page.getByLabel(l("Set hours for")).selectOption("6");
    await choose("8 am");
    await page.setViewportSize({ width: 1440, height: 1100 });
    await capture("21-Teacher-hours");
    await page.keyboard.press("Escape");
    await page.locator(".unsaved-hours .danger").click();
    await choose("Edit availability");
    const off = page.locator("dialog .days-off");
    await off.locator("summary").click();
    await off.locator("select").selectOption("lessons");
    await off.locator(".options button").nth(8).click();
    await off.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.locator(".changed-hours").waitFor();
    await capture("33-Check-a-day-off");
    await choose("Save hours");
    const proposal = page.locator(".reservation .review-dates");
    await proposal.locator("summary").click();
    await proposal.locator(".date-alternative").waitFor();
    await proposal.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("34-Suggest-another-time");
    await choose("Edit availability");
    await off.locator("summary").click();
    await off.locator("select").selectOption("off");
    await off.locator(".options button").click();
    await choose("Save hours");
    await choose("Preview application");
    await choose("Continue");
    await page.locator(".example-editor>summary").click();
    await page.locator("#example-Writing>summary").click();
    await page.setViewportSize({ width: 1440, height: 1200 });
    await page.locator(".example-editor").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("26-Teacher-example");
    await choose("Continue");
    await choose("Test a match");
    await page.locator(".test-result").waitFor();
    await page.setViewportSize({ width: 1440, height: 1470 });
    await page.locator(".application-grid").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await capture("16-Teacher-preview");
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("link", { name: l("Bandwise home") })
      .first()
      .click();
    await page.locator(".hero").waitFor();
    await capture("06-Mobile-home");
    await page.goto(pageUrl.href + "#teachers");
    await page.locator(".teacher-card").first().waitFor();
    await page.setViewportSize({ width: 390, height: 1080 });
    await capture("22-Mobile-directory");
    await page.setViewportSize({ width: 1440, height: 1150 });
    await page.goto(pageUrl.href + "#apply-demo");
    await showTeacherSignup(page, zh, async (view, file) => {
      if (!file) return;
      const height = {
        "signup-start": 1100,
        "signup-review": 1520,
        "signup-impact": 1410,
        "signup-student": 1360,
      }[view];
      await page.setViewportSize({ width: 1440, height });
      await page.evaluate(() => window.scrollTo(0, 0));
      await capture(file);
    });

    const outline = readFileSync(resolve(root, "docs/walkthrough" + locale + ".md"), "utf8")
      .trim()
      .split("\n\n")
      .slice(2)
      .map((block) => {
        const text = block
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        return text.startsWith("## ") ? "<h2>" + text.slice(3) + "</h2>" : "<p>" + text + "</p>";
      })
      .join("\n");
    const icon =
      "data:image/svg+xml;base64," +
      readFileSync(resolve(root, "public/favicon.svg")).toString("base64");
    const titles = zh
      ? [
          "首页",
          "讲解盲选",
          "匹配实验室",
          "第五周休假会怎样？",
          "单项专练",
          "认识 Maya",
          "分析错因",
          "雅思评分标准与研究依据",
          "选择讲解方式",
          "学习画像与匹配依据",
          "独立作答与自查",
          "匹配与费用预览",
          "手机端查看结果",
          "更新推荐与撤销",
          "学习计划",
          "整期建议课表",
          "帮我选择",
          "教师对比",
          "课程方案",
          "能力小测",
          "小测前后对比",
          "示例解析",
          "每周练习进度",
          "成绩更新",
          "预约课程",
          "50 分钟首课安排",
          "学生留言",
          "教师工作台",
          "老师核对课表",
          "课前准备草稿",
          "老师回复",
          "学生端结果",
          "首课前练习",
          "编辑授课时间",
          "查看停课影响",
          "建议替代时段",
          "老师撰写讲解",
          "教师主页预览",
          "手机首页",
          "手机找老师",
          "新老师入驻",
          "核对双语资料",
          "讲解如何影响匹配",
          "学生眼中的新老师",
        ]
      : [
          "Homepage",
          "Blind feedback comparison",
          "Match lab",
          "A teacher takes week five off",
          "Focused lesson",
          "Meet Maya",
          "Feedback on a missed question",
          "IELTS criterion and research",
          "Choose a coaching style",
          "Coaching profile and evidence",
          "Independent practice and self-check",
          "Fit and price preview",
          "Mobile feedback choice",
          "Updated match and undo",
          "Study plan",
          "Proposed course calendar",
          "Help me choose",
          "Teacher comparison",
          "Course options",
          "Skill check",
          "Before and after",
          "Sample feedback",
          "Weekly progress",
          "Updated scores",
          "Booking",
          "First 50 minutes",
          "Student note",
          "Teacher workspace",
          "Schedule for the teacher",
          "Preparation draft",
          "Teacher reply",
          "Student update",
          "Lesson warm-up",
          "Teaching hours",
          "Check a day off",
          "Another time in the same week",
          "Teacher writing a reply",
          "Teacher preview",
          "Mobile home",
          "Mobile directory",
          "New teacher signup",
          "Bilingual profile check",
          "How one reply affects fit",
          "A student’s view of a new teacher",
        ];
    if (titles.length !== list.length) throw Error("Check screenshot titles");
    const gallery = list
      .map(
        (name, i) =>
          '<a href="' +
          name +
          '" target="_blank" rel="noopener"><img alt="" src="' +
          name +
          '">' +
          titles[i] +
          "</a>",
      )
      .join("\n");
    const fields = {
      title: l("Presenting Bandwise"),
      lab: l("Open match lab"),
      feedback: zh ? "打开讲解对比" : "Compare feedback",
      student: l("Start student demo"),
      report: l("Matching review"),
      signup: zh ? "体验新老师入驻" : "Try teacher signup",
      teacher: zh ? "打开教师端演示" : "Start teacher demo",
      icon,
      walkthrough: outline,
      screens: gallery,
      review,
      lang: zh ? "zh-CN" : "en",
      code: zh ? "zh" : "en",
      otherLanguage: zh ? "en" : "zh-CN",
      switchText: zh ? "English" : "中文版",
      switchHref: zh ? "Presenter-Guide.html" : "Presenter-Guide.zh.html",
      home: zh ? "打开首页" : "Open homepage",
      tag: zh ? "两分钟演示 · 更多场景可选" : "Two-minute pitch · Optional deep dive",
      intro: zh
        ? "在新标签页中打开演示，把这份指南留在手边。所有人物都是虚构的，演示不会创建真实预约或产生费用。"
        : "Open the demo in another tab and keep these notes handy. All profiles are fictional. No booking or payment will go through.",
      preview: zh ? "演示截图" : "Pitch screenshots",
      footnote: zh
        ? "点击图片可查看原图。演示以新加坡时间 2026 年 12 月 13 日中午为起点。直接打开网站可按当前时间体验。"
        : "Open a screenshot at full size. The guide replays the proposal at noon in Singapore on 13 December 2026. Open the website directly to use the current date.",
    };
    const guideText = readFileSync(resolve(root, "docs/presenter.html"), "utf8").replace(
      /{{(\w+)}}/g,
      (_, key) => {
        if (!Object.hasOwn(fields, key)) throw Error("Unknown presenter guide field " + key);
        return fields[key];
      },
    );
    writeFileSync(resolve(out, guide), guideText);
    await page.goto(pathToFileURL(resolve(out, guide)).href);
    await page.getByRole("heading", { name: l("Presenting Bandwise") }).waitFor();
    await page.evaluate(async () => Promise.all(Array.from(document.images).map((img) => img.decode())));
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 890 });
      if (await page.evaluate(() => document.body.scrollWidth > innerWidth))
        throw Error("Presenter guide overflow");
    }
    const [opened] = await Promise.all([
      context.waitForEvent("page"),
      page.getByRole("link", { name: l("Start student demo") }).click(),
    ]);
    await opened.getByRole("button", { name: l("See Maya’s matches") }).waitFor();
    await opened.locator(".replay-clock").waitFor();
    // Return to the guide after each check. Inactive tabs may pause the
    // animation frames Playwright needs to confirm the next link is stable.
    await opened.close();
    for (const [label, selector] of [
      [fields.feedback, "#feedback"],
      ["Open match lab", ".lab-board"],
      [fields.teacher, ".teacher-demo-head"],
      [fields.signup, "#teacher-name"],
      ["Matching review", ".summary"],
    ]) {
      const [target] = await Promise.all([
        context.waitForEvent("page"),
        page
          .getByRole("link", {
            name: [fields.teacher, fields.signup, fields.feedback].includes(label) ? label : l(label),
          })
          .click(),
      ]);
      await target.locator(selector).waitFor();
      if ([".lab-board", ".teacher-demo-head", "#teacher-name"].includes(selector))
        await target.locator(".replay-clock").waitFor();
      if (selector === "#feedback") {
        await target.waitForFunction(() => document.activeElement?.id === "feedback");
        if (
          Math.abs(await target.locator(selector).evaluate((el) => el.getBoundingClientRect().top)) > 5
        )
          throw Error("Feedback deep link missed the comparison");
      }
      await target.locator('html[lang="' + fields.lang + '"]').waitFor();
      for (const width of [320, 390, 768, 1440]) {
        await target.setViewportSize({ width, height: 900 });
        if (await target.evaluate(() => document.body.scrollWidth > innerWidth))
          throw Error(label + " overflow at " + width);
      }
      if (selector === ".summary") {
        await target.getByRole("link", { name: l("Open match lab") }).click();
        await target.locator(".lab-board").waitFor();
        await target.locator(".replay-clock").waitFor();
        await target.locator('html[lang="' + fields.lang + '"]').waitFor();
      }
      await target.close();
    }
    if (errors.length) throw Error(errors.join(", "));
    await context.close();
    bundle.push(guide, review, ...list);
    console.log(
      "Verified " +
        (zh ? "Chinese" : "English") +
        " presenter guide and " +
        list.length +
        " screenshots.",
    );
  }
} finally {
  await browser.close();
}

// An explicit allowlist keeps the ZIP independent of any other workspace files.
// Writing to stdout also avoids updating a previous archive in place.
const archive = spawnSync("zip", ["-qX", "-", ...bundle], {
  cwd: out,
  maxBuffer: 32 * 1024 * 1024,
});
if (archive.error?.code === "ENOENT") {
  console.log("Guide and screenshots ready. Install the zip utility to bundle them.");
} else {
  if (archive.error || archive.status !== 0) throw archive.error || Error(archive.stderr.toString());
  writeFileSync(resolve(out, "Bandwise-Presentation.zip"), archive.stdout);
  console.log("Packaged the bilingual offline demo, guides, matching reviews and screenshots.");
}
