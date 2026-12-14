import { expect, test, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { examples } from "../lib/examples";
import { demoGoals, type Account, type Reservation } from "../lib/model";
import { dateKey, day, wallClock } from "../lib/schedule";

const file = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const toggle = (page: Page) => page.locator("header .language-switch").click();
const session = (name: string) => ({
  "oai-authenticated-user-id": "test-" + name,
  "oai-authenticated-user-email": name + "@example.test",
});
const phone = { width: 390, height: 844 };
async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
}
test.use({ reducedMotion: "reduce" });
test("larger text reflows the header and a keyboard can enter and exit the mobile menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 730 });
  await page.goto(file + "?lang=en#teach");
  await page.evaluate(() => (document.documentElement.style.fontSize = "125%"));
  const menu = page.locator(".menu-toggle");
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#navigation a").first()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#navigation a").nth(1)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(page.locator("#navigation a").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".teacher-card").first()).toBeVisible();
  for (const [width, textSize] of [
    [360, 125],
    [501, 150],
    [741, 200],
    [768, 150],
    [1366, 175],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    for (const screen of ["demo", "teach"]) {
      await page.goto(file + "?lang=en#" + screen);
      await page.locator(screen === "demo" ? ".demo-intro" : ".join-panel").waitFor();
      await page.evaluate((v) => (document.documentElement.style.fontSize = v + "%"), textSize);
      for (let i = 0; i < 2; i++) {
        const ok = await page.locator(".site-header").evaluate(async (header) => {
          await document.fonts.ready;
          const links = Array.from(
            header.querySelectorAll<HTMLElement>("a, button, .tour-brand > span"),
          ).filter((el) => el.offsetWidth > 0);
          return (
            header.scrollWidth <= innerWidth &&
            links.every((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.left >= 0 &&
                r.right <= innerWidth &&
                el.scrollWidth <= el.clientWidth + 2 &&
                el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
              );
            })
          );
        });
        expect(ok, screen + " at " + width + " px").toBe(true);
        await toggle(page);
      }
    }
  }
});
test("the plan keeps its primary action in view and jumps with keyboard focus, even on a narrow phone", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto(file + "?lang=en#demo");
  await button(page, "See Maya’s matches").click();
  await page.evaluate(() => document.fonts.ready);
  await expect(button(page, "Try booking with Ellie")).toBeInViewport({ ratio: 1 });
  for (const width of [390, 320, 1366]) {
    await page.setViewportSize({ width, height: width < 390 ? 630 : 844 });
    const nav = page.locator(".plan-navigation");
    const course = nav.locator('[data-section="course-path"]');
    await expect(course).toBeVisible({ visible: width < 981 });
    for (const key of ["weekly-plan", "compare", ...(width < 981 ? ["course-path"] : []), "top-match"]) {
      const target = page.locator("#" + key);
      const link = nav.locator('[data-section="' + key + '"]');
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(target).toBeFocused();
      await expect(link).toHaveAttribute("aria-current", "location");
      await expect
        .poll(async () => Math.round((await target.boundingBox())!.y))
        .toBeGreaterThanOrEqual(44);
      expect((await target.boundingBox())!.y).toBeLessThan(80);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    }
  }
});
test("students can require a language without changing that choice when switching the interface", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto(file + "?lang=en#quiz");
  await button(page, /IELTS Academic/).click();
  await button(page, "Continue").click();
  await page.getByLabel("Current band").selectOption("6");
  await button(page, "Continue").click();
  await button(page, /^Reading/).click();
  await button(page, "Continue").click();
  await button(page, "Skip practice").click();
  await button(page, "Continue").click();
  await page.getByLabel("Teacher speaks").selectOption("Mandarin");
  await toggle(page);
  await expect(page.locator(".spoken-goal select")).toHaveValue("Mandarin");
  await button(page, "查看匹配结果").click();
  await expect(page.locator("#top-match")).toContainText("Sophia Chen");
  await expect(page.locator("#top-match")).toContainText("普通话");
  await button(page, "调整匹配").click();
  await expect(page.locator("dialog .spoken-goal select")).toHaveValue("Mandarin");
  await page.locator("dialog .language-switch").click();
  await expect(page.getByLabel("Teacher speaks")).toHaveValue("Mandarin");
  await page.keyboard.press("Escape");
  await page.goto(file + "?lang=en#teachers");
  await expect(page.getByLabel("Filter by spoken language")).toHaveValue("Mandarin");
  await expect(page.locator(".teacher-card")).toHaveCount(1);
  await expect(page.locator(".teacher-card")).toContainText("Sophia Chen");
  await button(page, "Clear filters").first().click();
  await expect(page.locator(".teacher-card")).toHaveCount(8);
  await page.goto(file + "?lang=en#plan");
  await expect(page.locator(".page-heading")).toContainText("Mandarin");
  await page.reload();
  await expect(page.locator("#top-match")).toContainText("Sophia Chen");
});
test("each side sees the same appointment in the right time zone, including after switching languages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto(file + "?lang=en#demo");
  await button(page, "See Maya’s matches").click();
  await button(page, "Try booking with Ellie").click();
  const chosen = page.locator("dialog .booking-suggest small");
  const chicago = await chosen.innerText();
  await page.locator("dialog .timezone button").click();
  await page.locator("dialog .timezone select").selectOption("Asia/Shanghai");
  const shanghai = await chosen.innerText();
  expect(shanghai).not.toBe(chicago);
  await button(page, "Review booking").click();
  await expect(page.getByRole("dialog")).toContainText(shanghai);
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await expect(page.locator(".lesson-metadata")).toContainText(chicago);
  await expect(page.locator(".local-counterpart")).toContainText(shanghai);
  await button(page, "Accept request").click();
  await button(page, "Confirm lesson").click();
  await page.getByRole("link", { name: "See student update" }).click();
  await expect(page.locator("#lessons .lesson-metadata")).toContainText(shanghai);
  await expect(page.locator("#lessons .local-counterpart")).toContainText(chicago);
  await toggle(page);
  await expect(page.locator("#lessons .lesson-metadata")).toContainText("GMT+8");
  await expect(page.locator("#lessons .local-counterpart")).toContainText("本机时间");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
});

test("a bilingual first-lesson note reaches the demo teacher and the response reaches the student", async ({
  page,
}) => {
  const student = "我想学习如何用例子支持论点。";
  const teacher = "Bring one paragraph and your original question.";
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto(file + "?lang=en#demo");
  await button(page, "See Maya’s matches").click();
  await button(page, "Try booking with Ellie").click();
  await button(page, "Review booking").click();
  await button(page, /Note to your teacher/).click();
  const input = page.locator("dialog textarea");
  await input.fill("example＠example.test");
  await expect(button(page, "Confirm demo")).toBeDisabled();
  await expect(page.locator(".lesson-note [role=alert]")).toBeVisible();
  await input.fill(student);
  await button(page, "Back").click();
  await button(page, "Review booking").click();
  await page.locator("dialog .language-switch").click();
  await expect(input).toHaveValue(student);
  await page.locator("dialog .language-switch").click();
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await expect(page.locator(".shared-lesson-note")).toContainText(student);
  await button(page, "Accept request").click();
  await button(page, /Preparation for the student/).click();
  await page.locator(".decision-confirm textarea").fill("https://example.test");
  await expect(button(page, "Confirm lesson")).toBeDisabled();
  await page.locator(".decision-confirm textarea").fill(teacher);
  await button(page, "Go back").click();
  await button(page, "Accept request").click();
  await expect(page.locator(".decision-confirm textarea")).toHaveValue(teacher);
  await button(page, "Confirm lesson").click();
  await page.getByRole("link", { name: "See student update" }).click();
  await expect(page.locator("#lessons .preparation")).toContainText(teacher);
  await expect(page.locator("#lessons")).toContainText(student);
  await expect(page.locator(".possible-time")).toHaveCount(0);
  await expect(page.locator(".other-options")).toContainText("Explore more lessons");
  await button(page, "Writing warm-up").click();
  await expect(page.getByRole("dialog")).toContainText("Essay development");
  await page.locator(".practice-options button").nth(1).click();
  await expect(page.locator(".practice-feedback")).toContainText("That’s right");
  await page.locator("dialog .language-switch").click();
  await expect(page.locator(".practice-feedback")).toContainText("答对了");
  await page.locator("dialog .language-switch").click();
  await button(page, "Back to plan").click();
  await toggle(page);
  await expect(page.locator("#lessons .preparation")).toContainText(teacher);
  await expect(page.locator("#lessons .preparation")).toContainText("首课前请准备");
  await toggle(page);
  await button(page, /Reset demo/).click();
  await expect(page.locator("#lessons")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(
    student,
  );
});
test("a teacher can preview, customize one day, leave and resume a practice application", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(file + "?lang=en#teacher-demo");
  await button(page, "Preview profile").click();
  await expect(page.locator("dialog")).toContainText("Ellie Parker");
  await button(page, "Back to teacher space").click();
  await button(page, "Preview application").click();
  await button(page, "Continue").click();
  await expect(button(page, "Continue")).toBeInViewport({ ratio: 1 });
  await button(page, "Continue").click();
  const hours = page.getByLabel("Set hours for");
  await hours.selectOption("6");
  await button(page, "8 am").click();
  await expect(page.locator(".week-summary")).toContainText("Sat");
  await expect(page.locator(".teach-form")).toContainText("29 weekly");
  await button(page, "Use regular hours").click();
  await expect(page.locator(".teach-form")).toContainText("30 weekly");
  await button(page, "8 am").click();
  await button(page, "Back to regular hours").click();
  await expect(button(page, "8 am")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox").check();
  await button(page, "Exit").click();
  await page.getByRole("link", { name: "Student", exact: true }).click();
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await button(page, "Resume application").click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await hours.selectOption("6");
  await expect(button(page, "8 am")).toHaveAttribute("aria-pressed", "false");
  await toggle(page);
  await expect(page.locator(".teach-form")).toContainText("29 个上课时段");
  await toggle(page);
  await button(page, "Exit").click();
  await button(page, /Reset demo/).click();
  await expect(page.locator(".teacher-workspace")).toBeVisible();
  await expect(button(page, "Resume application")).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem("bw.application"))).toBeNull();
});

test("a signed-in applicant resumes in the same tab, with no saved consent or transfer to another account", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.setExtraHTTPHeaders(session("new-draft"));
  await page.goto("/?lang=en#teach");
  await button(page, "Apply to teach").click();
  await page.getByLabel("Public name").fill("Lin Wen");
  await page.getByLabel("Country").fill("China");
  await page.locator(".custom-bio>summary").click();
  await page
    .getByLabel("Introduce yourself")
    .fill("I teach you how to turn reading clues into strong, clear paragraphs for IELTS Writing.");
  await page.getByLabel("Profile photo").setInputFiles("public/images/teachers-a.webp");
  await expect(button(page, "Remove")).toBeVisible();
  await audit(page);
  await button(page, "Continue").click();
  await page.getByLabel("Qualification").fill("CELTA");
  await page.getByLabel("Years teaching").fill("5");
  await page.getByLabel(/Price per 50/).fill("49");
  await button(page, "Academic").click();
  await button(page, "Writing").click();
  await button(page, "Continue").click();
  await button(page, "Wed").click();
  await button(page, "Sun").click();
  await button(page, "9 am").click();
  await page.getByLabel("Set hours for").selectOption("0");
  await button(page, "10 am").click();
  await page.getByRole("checkbox").check();
  await button(page, "Save & exit").click();
  await expect(button(page, "Resume application")).toBeVisible();
  await page.reload();
  await button(page, "Resume application").click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(page.locator(".week-summary")).toContainText("Sun");
  await expect(page.locator(".teach-form")).toContainText("3 weekly starts");
  await audit(page);
  await button(page, "Step 1, Profile").click();
  await expect(page.getByLabel("Public name")).toHaveValue("Lin Wen");
  await expect(button(page, "Remove")).toBeVisible();
  await button(page, "Step 2, Teaching").click();
  await expect(page.getByLabel(/Price per 50/)).toHaveValue("49");
  await page.getByLabel(/Price per 50/).fill("");
  await page.reload();
  await button(page, "Resume application").click();
  await expect(page.getByLabel(/Price per 50/)).toHaveValue("");
  await expect(button(page, "Step 3, Availability")).toBeDisabled();
  await button(page, "Save & exit").click();
  await button(page, "Discard draft").click();
  await button(page, "Keep draft").click();
  await button(page, "Discard draft").click();
  await button(page, "Confirm discard").click();
  await expect(button(page, "Apply to teach")).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("bw.application"))).toBeNull();
  await button(page, "Apply to teach").click();
  await page.getByLabel("Public name").fill("Private unsent name");
  await button(page, "Save & exit").click();
  await page.setExtraHTTPHeaders(session("different-applicant"));
  await page.reload();
  await button(page, "Apply to teach").click();
  await expect(button(page, "Resume application")).toHaveCount(0);
  await expect(page.getByLabel("Public name")).not.toHaveValue("Private unsent name");
  expect(await page.evaluate(() => sessionStorage.getItem("bw.application"))).toBeNull();
});

function exampleAccount(): Account {
  const now = Date.now();
  const { id, portrait, sample, ...profile } = examples[0];
  function item(
    studentName: string,
    status: Reservation["status"],
    fromNow: number,
    age = 1,
  ): Reservation {
    return {
      id: studentName,
      teacherId: id,
      teacherName: profile.name,
      studentName,
      status,
      starts: now + fromNow * day,
      created: now - age * 3600000,
      rate: profile.rate,
      lessons: 12,
      course: "Writing intensive",
      contact: status === "accepted" ? "student@example.test" : null,
      goals: { ...demoGoals, zone: "Asia/Shanghai" },
    };
  }
  return {
    name: "Ellie",
    email: "teacher@example.test",
    reviewer: false,
    payments: false,
    bookings: [],
    application: { id, profile, submitted: now, status: "approved", email: "teacher@example.test" },
    teaching: [
      item("Mina", "requested", 1),
      item("Alex", "accepted", 3),
      item("Kai", "requested", 5, 47),
      item("Lin", "accepted", 2),
      item("Hanna", "declined", -1),
      item("Sid", "requested", 4, 50),
      item("Andy", "cancelled", -2),
    ],
  };
}
test("an applicant can check approval on a small phone without an empty inbox hiding their status", async ({
  page,
}) => {
  const account = exampleAccount();
  account.application!.profile.name = "Alexandra García Márquez";
  account.application!.status = "pending";
  account.teaching = [];
  await page.route("**/api/account", (r) => r.fulfill({ json: { account } }));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?lang=en#teach");
  await expect(page.locator(".application-status .status-pending")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Edit profile")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".quiet-inbox")).toHaveCount(0);
  const icon = page.locator(".desk-head .portrait");
  const box = await icon.boundingBox();
  expect(box?.width).toBe(box?.height);
  await expect(icon.locator(".initials")).toHaveAttribute("data-initials", "AG");
  expect(
    await icon
      .locator(".initials")
      .evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight),
  ).toBe(true);
  await audit(page);
  await toggle(page);
  await expect(page.locator(".application-status .status-pending")).toHaveText("审核中");
  account.application!.status = "approved";
  await button(page, "刷新状态").click();
  await expect(page.locator(".status-approved")).toBeVisible();
  await expect(page.locator(".quiet-inbox")).toBeVisible();
  await expect(button(page, "编辑授课时间")).toBeEnabled();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
});
test("a busy teacher sees the most urgent reply first, then can find future or past lessons on a phone", async ({
  page,
}) => {
  const account = exampleAccount();
  await page.route("**/api/account", (r) => r.fulfill({ json: { account } }));
  await page.route("**/api/reservations", (r) => {
    const { id, action, teacherNote } = r.request().postDataJSON();
    const lesson = account.teaching.find((v) => v.id === id)!;
    lesson.status = action === "accept" ? "accepted" : "declined";
    lesson.teacherNote = teacherNote;
    return r.fulfill({ json: { status: lesson.status } });
  });
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto("/?lang=en#teach");
  const cards = page.locator("#student-requests .reservation");
  await expect(cards).toHaveCount(5);
  await expect(page.locator(".menu-toggle")).toHaveAccessibleName(/2 requests awaiting reply/);
  await expect(cards.first()).toContainText("Kai");
  await expect(cards.first()).toContainText("Student’s time");
  await expect(cards.first()).toContainText("Reply by");
  await button(page, "Show 2 more").click();
  await expect(cards).toHaveCount(7);
  await button(page, /History 3/).click();
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText("Expired");
  await button(page, /Upcoming 2/).click();
  await expect(cards.first()).toContainText("Lin");
  await button(page, /Needs reply 2/).click();
  await expect(cards).toHaveCount(2);
  await audit(page);
  await button(page, "Accept request").first().click();
  await button(page, /Preparation for the student/).click();
  await page.locator(".decision-confirm textarea").fill("Bring your most recent essay.");
  await button(page, "Confirm lesson").click();
  await expect(button(page, /Upcoming 3/)).toBeVisible();
  await expect(page.locator(".menu-toggle")).toHaveAccessibleName(/1 request awaiting reply/);
  await expect(page.locator(".decision-result")).toContainText("Kai · Accepted");
  await button(page, "View details").click();
  await expect(button(page, /Upcoming 3/)).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(3);
  await expect(cards.last()).toContainText("Bring your most recent essay.");
  await toggle(page);
  await expect(cards.last()).toContainText("我的首课准备建议");
  await expect(cards.last()).toContainText("Bring your most recent essay.");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
});

test("both schedule editors show a first lesson and an ongoing proposal on the same day", async ({
  page,
}) => {
  const account = exampleAccount();
  const shared = (Math.floor(Date.now() / day) + 3) * day + 10 * 3600000;
  Object.assign(account.application!.profile, {
    zone: "UTC",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    hours: [10, 11],
  });
  const [first, course] = account.teaching;
  account.teaching = [
    { ...first, starts: shared, lessons: 1 },
    {
      ...course,
      created: shared - 7 * day,
      starts: shared - 5 * day,
      lessons: 2,
      proposedStarts: [shared - 5 * day, shared + 3600000],
    },
  ];
  await page.route("**/api/account", (r) => r.fulfill({ json: { account } }));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/?lang=en#teach");
  const days = page.locator(".days-off");
  const marked = days.locator('[data-date="' + dateKey(shared) + '"]');
  const inspect = async () => {
    await days.locator("summary").click();
    await days.getByRole("combobox").selectOption("lessons");
    await expect(days.locator("button")).toHaveCount(1);
    await expect(marked).toContainText("First lesson");
    await expect(marked).toContainText("Proposed");
    await marked.click();
    const affected = page.locator(".changed-hours");
    await expect(affected).toContainText("Existing commitments");
    await expect(affected).toContainText("1 proposed lesson to revisit");
    await marked.click();
    await expect(affected).toHaveCount(0);
  };
  await button(page, "Edit availability").click();
  await inspect();
  await page.locator("dialog .language-switch").click();
  await expect(marked).toContainText("首课预约");
  await expect(marked).toContainText("建议上课日");
  await page.locator("dialog .language-switch").click();
  await button(page, "Cancel").click();
  if (await button(page, "Discard changes").isVisible()) await button(page, "Discard changes").click();
  await button(page, "Edit profile").click();
  await button(page, "Continue").click();
  await button(page, "Continue").click();
  await inspect();
  await audit(page);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
});

test("a teacher changes a simulated calendar, with an explicit warning for current requests and a reversible reset", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 625 });
  await page.goto(file + "?lang=en#teacher-demo");
  const metadata = await page.locator(".lesson-metadata").innerText();
  await button(page, "Edit availability").click();
  const modal = page.locator("dialog");
  await expect(button(page, "Save hours")).toBeDisabled();
  await modal.locator(".days-off summary").click();
  await modal.locator(".days-off button").first().click();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Discard your schedule changes?")).toBeVisible();
  await button(page, "Keep editing").click();
  await modal
    .locator("button[aria-pressed=false]")
    .filter({ hasText: /^9 am$/ })
    .click();
  await expect(button(page, "Save hours")).toBeEnabled();
  await modal.locator(".language-switch").click();
  await expect(modal.locator(".days-off summary")).toContainText("已选 1 天");
  await modal.locator(".language-switch").click();
  for (const el of await modal.locator(".days-off button").all())
    if ((await el.getAttribute("aria-pressed")) === "false") await el.click();
  await expect(modal.locator(".changed-hours")).toContainText("Existing commitments");
  await expect(modal.locator(".hours-row")).toContainText("0 openings");
  expect(await modal.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  await button(page, "Save hours").click();
  await expect(page.locator(".desk-pricing")).toContainText("35");
  await expect(page.locator(".lesson-metadata")).toHaveText(metadata);
  const warning = page.locator(".reservation .hours-warning");
  await expect(warning).toContainText("outside your current teaching hours");
  await button(page, "Accept request").click();
  await expect(page.locator(".decision-confirm .hours-warning")).toContainText("Only accept");
  await toggle(page);
  await expect(page.locator(".decision-confirm .hours-warning")).toContainText("不在当前授课时段");
  await toggle(page);
  await button(page, "Confirm lesson").click();
  await expect(warning).toContainText("still confirmed");
  await expect(page.locator(".lesson-metadata")).toHaveText(metadata);
  await button(page, "Preview profile").click();
  await expect(modal.locator(".next-slot")).toContainText("No openings");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Student", exact: true }).click();
  await expect(page.locator("#lessons")).toContainText("Ellie");
  await expect(page.locator("#lessons .hours-warning")).toHaveCount(0);
  await expect(page.locator("#top-match")).not.toContainText("Ellie Parker");
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await button(page, "Edit availability").click();
  await expect(modal.locator(".hours-row")).toContainText("0 openings");
  await button(page, "Cancel").click();
  await button(page, "Reset demo").click();
  await expect(page.locator(".desk-pricing")).toContainText("30");
  await button(page, "Preview profile").click();
  await expect(modal.locator(".next-slot")).not.toContainText("No openings");
});
test("a minute tick does not replace a teacher's draft reply", async ({ page }) => {
  await page.clock.install();
  await page.goto(file + "?lang=en#teacher-demo");
  const deadline = await page.locator(".reply-due").innerText();
  await button(page, "Accept request").click();
  await button(page, /Preparation for the student/).click();
  await page.locator(".decision-confirm textarea").fill("Bring a speaking task.");
  await page.clock.fastForward(61000);
  await expect(page.locator(".decision-confirm textarea")).toHaveValue("Bring a speaking task.");
  await expect(page.locator(".reply-due")).toHaveText(deadline);
});

test("a teacher can review a later proposed lesson, take that day off and undo it in another language", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 320, height: 660 });
  await page.goto(file + "?lang=en#teacher-demo");
  const meta = page.locator(".lesson-metadata");
  const first = await meta.innerText();
  const proposal = page.locator(".reservation .course-dates");
  await proposal.locator("summary").click();
  await expect(proposal.locator("time")).toHaveCount(12);
  const dates = await proposal
    .locator("time")
    .evaluateAll((rows) => rows.map((t) => t.getAttribute("datetime")!));
  const zone = examples.find((t) => t.name === "Ellie Parker")!.zone;
  const later = dateKey(wallClock(Date.parse(dates[8]), zone));
  await button(page, "Edit availability").click();
  const days = page.locator("dialog .days-off");
  await days.locator("summary").click();
  const next = days.locator('[data-date="' + later + '"]');
  await expect(next).toHaveCount(0);
  const menu = days.getByRole("combobox");
  await menu.selectOption("lessons");
  await expect(next).toContainText("Proposed");
  await expect(days.locator("button")).toHaveCount(12);
  await next.click();
  await expect(page.locator(".changed-hours")).toContainText("1 proposed lesson to revisit");
  await expect(page.locator(".changed-hours")).not.toContainText("Existing commitments");
  await page.locator("dialog .language-switch").click();
  await expect(menu).toHaveValue("lessons");
  await expect(next).toHaveAttribute("aria-pressed", "true");
  const month = Date.parse(later.slice(0, 7) + "-01");
  await menu.selectOption(String(month));
  await expect(next).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".changed-hours")).toContainText("需与学生协调");
  await audit(page);
  expect(await page.locator("dialog").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await button(page, "保存时间").click();
  await expect(proposal.locator("summary")).toContainText("1 节待核对");
  if (!(await proposal.evaluate((el) => (el as HTMLDetailsElement).open)))
    await proposal.locator("summary").click();
  await expect(proposal.locator(".date-row").nth(8)).toContainText("待核对");
  await expect(proposal.locator(".date-row").nth(8).locator("time")).toHaveAttribute(
    "datetime",
    dates[8],
  );
  await expect(proposal.locator(".date-alternative")).toContainText("建议改为");
  const alternative = await proposal.locator(".date-alternative").getAttribute("data-slot");
  expect(Number(alternative)).toBeGreaterThan(Date.parse(dates[7]));
  expect(Number(alternative)).toBeLessThan(Date.parse(dates[9]));
  await toggle(page);
  await expect(meta).toHaveText(first, { useInnerText: true });
  await page.getByRole("link", { name: "Student", exact: true }).click();
  const student = page.locator("#lessons .course-dates");
  await expect(student.locator("summary")).toContainText("1 to check");
  await student.locator("summary").click();
  await expect(student.locator(".date-alternative")).toHaveAttribute("data-slot", alternative!);
  await expect(student.locator(".date-alternative")).toContainText("Possible alternative");
  await audit(page);
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await button(page, "Edit availability").click();
  await days.locator("summary").click();
  await menu.selectOption("off");
  await expect(next).toHaveAttribute("aria-pressed", "true");
  await next.click();
  await expect(days).toContainText("No days off selected");
  await button(page, "Save hours").click();
  await expect(proposal.locator("summary")).not.toContainText("to check");
  await expect(meta).toHaveText(first, { useInnerText: true });
});
