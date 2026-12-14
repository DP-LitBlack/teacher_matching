import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { demoGoals, exampleGoals } from "../lib/model";
import { examples } from "../lib/examples";

const offline = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const plan = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem("bw.plan") ?? "null"));
const toggle = (p: Page) => p.locator("header .language-switch").click();
const within = (p: Page) => p.locator("dialog[open] .language-switch").click();
const session = (user: string) => ({
  "oai-authenticated-user-id": "test-" + user,
  "oai-authenticated-user-email": user + "@example.test",
});
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll("dialog[open]")].every(
          (e) => e.scrollWidth <= e.clientWidth + 1,
        ),
      ),
    )
    .toBe(true);
}
async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
}
test.use({ reducedMotion: "reduce" });

test("the public preview hides both authors and lets a visitor learn without voting or saving", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/?lang=en#home");
  await button(page, "Compare feedback").click();
  const comparison = page.locator("#feedback");
  await expect(comparison).toBeInViewport();
  for (const [skill, question] of [
    ["Reading", "museum"],
    ["Speaking", "neighbourhood"],
    ["Listening", "café"],
    ["Writing", "cycle lanes"],
  ]) {
    await comparison.getByRole("button", { name: skill, exact: true }).click();
    await expect(comparison.locator(".teaching-prompt")).toContainText(question);
    await expect(comparison.locator(".teacher-reply")).toHaveCount(2);
    await expect(comparison.locator(".portrait")).toHaveCount(0);
    await expect(comparison).not.toContainText(/Parker|Brooks|Mehta|Chen|Mitchell|\$/);
    await fits(page);
  }
  await button(page, "Reveal both without choosing").click();
  await expect(comparison.locator(".reply-teachers")).toContainText("Ellie Parker");
  await expect(comparison.locator(".reply-teachers")).toContainText("Daniel Brooks");
  await expect(comparison.locator(".choice-action")).toHaveCount(0);
  await comparison.locator(".try-transfer summary").click();
  await comparison.locator(".try-transfer button").first().click();
  await expect(comparison.locator(".try-transfer [role=status]")).toContainText("Look at the clue");
  await comparison.locator(".try-transfer button").last().click();
  await expect(comparison.locator(".try-transfer [role=status]")).toContainText("That’s right");
  await toggle(page);
  await expect(comparison.locator(".try-transfer [role=status]")).toContainText("答对了");
  await button(page, "查看英文原文").click();
  await expect(comparison.locator(".teacher-reply").first()).toContainText("Now we know");
  await button(page, "换一组").click();
  await expect(comparison.locator(".reply-reveal")).toHaveCount(0);
  await expect(comparison.locator(".teacher-reply").first()).not.toContainText("Now we know");
  await fits(page);
  expect(await plan(page)).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("bw.quiz"))).toBeNull();
});

test("a style follows the student through a bilingual quiz without preselecting an exam or overwriting the draft", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.goto(offline + "?lang=zh#home");
  await button(page, "我喜欢 B 的讲解").click();
  await button(page, "带着偏好开始匹配").click();
  await expect(page.locator(".quiz-style")).toContainText("提问引导");
  await expect(button(page, "下一步")).toBeDisabled();
  await toggle(page);
  await page.getByRole("button", { name: /IELTS Academic/ }).click();
  await button(page, "Continue").click();
  await page.getByLabel("Current band").selectOption("6");
  await page.getByLabel("Target band").selectOption("7.5");
  await button(page, "Continue").click();
  await page.getByRole("button", { name: /Writing/ }).click();
  await button(page, "Continue").click();
  await button(page, "Skip practice").click();
  await page.reload();
  await expect(page.locator(".quiz-style")).toContainText("Guided questions");
  await page.locator("header .logo").click();
  await button(page, "I prefer A").click();
  await button(page, "Match with this style").click();
  await expect(page.locator(".quiz-style")).toContainText("Worked example");
  await expect(button(page, "8 weeks")).toBeVisible();
  await button(page, "8 weeks").click();
  await button(page, "Continue").click();
  await button(page, "Up to $35").click();
  await button(page, "See my matches").click();
  await expect(page.locator(".plan-comparison")).toContainText("Worked example");
  const saved = await plan(page);
  expect(saved).toMatchObject({
    target: 7.5,
    exam: "Academic",
    current: 6,
    focus: ["Writing"],
    feedbackStyle: { skill: "Writing", style: "model" },
  });
  expect(Object.keys(saved.feedbackStyle)).toEqual(["skill", "style"]);
  await button(page, "Clear style preference").click();
  expect((await plan(page)).feedbackStyle).toBeUndefined();
  await button(page, "Undo change").click();
  expect(await plan(page)).toEqual(saved);
  await button(page, "Edit answers").click();
  await button(page, "Clear preference").click();
  await expect(page.locator(".quiz-style")).toHaveCount(0);
  expect(await plan(page)).toEqual(saved);
});

test("a live plan previews a price change, preserves the existing plan on dismissal and shows the exact score effect", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?lang=en#home");
  await page.evaluate((goals) => localStorage.setItem("bw.plan", JSON.stringify(goals)), demoGoals);
  await page.goto("/?lang=en&view=plan#plan");
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  await button(page, "Compare teacher feedback").click();
  await button(page, "I prefer B").click();
  const impact = page.locator(".choice-impact");
  await expect(impact).toContainText("Daniel Brooks");
  await expect(impact).toContainText("$84 less");
  await expect(page.locator(".reply-score").last()).toContainText("81 → 87");
  await expect(page.locator(".choice-impact + .choice-action")).toBeVisible();
  await fits(page);
  await audit(page);
  await button(page, "Keep current results").click();
  expect(await plan(page)).toEqual(demoGoals);
  await button(page, "Compare teacher feedback").click();
  await button(page, "I prefer B").click();
  await within(page);
  await expect(impact).toContainText("少付 $84");
  await button(page, "应用偏好并更新匹配").click();
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await toggle(page);
  const chosen = await plan(page);
  expect(chosen).toEqual({ ...demoGoals, feedbackStyle: { skill: "Writing", style: "guide" } });
  await page.reload();
  await expect(page.locator(".top-match")).toContainText("$300");
  await button(page, "Why this match?").click();
  await expect(page.locator(".style-adjustment")).toContainText("Daniel · +6 fit points");
  await page.keyboard.press("Escape");
  await button(page, "Compare again").click();
  await page
    .locator(".teacher-reply")
    .filter({ hasText: "Protected lanes" })
    .getByRole("button")
    .click();
  await expect(impact.locator(".cost-more")).toContainText("$84 more");
  await button(page, "Keep current results").click();
  expect(await plan(page)).toEqual(chosen);
});

test("the presenter can compare on entry and show the selected coaching preference on both sides of an offline request", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.goto(offline + "?lang=en#demo");
  await button(page, "Try a blind comparison").click();
  await button(page, "I prefer B").click();
  await expect(page.locator(".choice-impact")).toContainText("$300");
  await button(page, "Apply to my matches").click();
  await expect(page.locator(".top-match")).toContainText("87");
  await button(page, "Try booking with Daniel").click();
  await page.locator(".lesson-preview summary").click();
  await expect(page.locator(".lesson-preview")).toContainText("Check your work");
  await expect(page.locator(".lesson-preview")).toContainText("Guided questions");
  await within(page);
  await expect(page.locator(".lesson-preview")).toContainText("课后自查");
  await expect(page.locator(".lesson-preview")).toContainText("提问引导");
  await within(page);
  await button(page, "Review booking").click();
  await expect(page.locator(".booking-style")).toContainText("Guided questions");
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await page.locator(".learning-brief summary").click();
  await expect(page.locator(".brief-style")).toContainText("spot and fix the problem myself");
  await toggle(page);
  await expect(page.locator(".brief-style")).toContainText("提问引导");
  await toggle(page);
  await button(page, "Exit demo").click();
  expect(await plan(page)).toBeNull();
  await page.locator(".hero-demo-link").click();
  await button(page, "See Maya’s matches").click();
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  await expect(page.locator(".plan-comparison")).not.toContainText("Guided questions");
});

test("teachers can revise a draft reply, catch contact details and test its effect before publishing to the demo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/?lang=en#teacher-demo");
  await button(page, "Preview application").click();
  await button(page, "Continue").click();
  await page.locator(".example-editor>summary").click();
  await page.locator("#example-Writing>summary").click();
  await expect(page.locator("#reply-Writing")).toHaveValue(/Protected lanes/);
  await page.getByRole("button", { name: /Step-by-step practice.*Set a short exercise/ }).click();
  await page.locator("#reply-Writing").fill("Send this to me at example@demo.test for more work.");
  await page.locator(".example-editor>summary").click();
  await button(page, "Continue").click();
  await expect(page.locator("#reply-Writing")).toBeFocused();
  await expect(page.locator(".teacher-actions")).toContainText("Complete or remove");
  const custom =
    "Circle the word people. Replace it with a group. Then show how that group would travel differently.";
  await page.locator("#reply-Writing").fill(custom);
  await page
    .locator("#translation-Writing")
    .fill("圈出 people，换成具体的群体，再写他们的出行方式会发生什么变化。");
  await toggle(page);
  await expect(page.locator("#reply-Writing")).toHaveValue(custom);
  await expect(page.locator("#example-Writing")).toContainText("分步练习");
  await fits(page);
  await audit(page);
  await toggle(page);
  await page.locator("#teaching-skills .options button").filter({ hasText: "Writing" }).click();
  await expect(page.locator("#example-Writing")).toHaveCount(0);
  await page.locator("#teaching-skills .options button").filter({ hasText: "Writing" }).click();
  await page.locator("#example-Writing>summary").click();
  await expect(page.locator("#reply-Writing")).toHaveValue(custom);
  await button(page, "Move Writing up").click();
  await button(page, "Continue").click();
  await button(page, "Test a match").click();
  await expect(page.locator(".sample-style-preview")).toContainText("Step-by-step practice");
  await button(page, "Preview profile").click();
  await page.locator(".published-replies>summary").click();
  await expect(page.locator("dialog .published-replies")).toContainText(custom);
  await page.keyboard.press("Escape");
  await page.getByRole("checkbox").check();
  await button(page, "Try submitting").click();
  await expect(page.getByText("Practice application complete")).toBeVisible();
  await page.getByRole("link", { name: "Student", exact: true }).click();
  await button(page, "Compare teacher feedback").click();
  await expect(page.locator(".teacher-reply").first()).toContainText(custom);
  await fits(page);
  await page.keyboard.press("Escape");
  await button(page, "Exit demo").click();
  await expect(page.locator("#feedback")).not.toContainText(custom);
});

test("approved examples populate the public comparison, pending replies and the visitor’s own profile stay out", async ({
  page,
  request,
}) => {
  const applications: { id: string; version: number }[] = [];
  const reviewer = session("reviewer");
  const profileOf = (index: number, name: string, reply: string) => {
    const { id, sample, portrait, history, photo, ...profile } = examples[index];
    return {
      ...profile,
      name,
      demonstrations: [
        { ...profile.demonstrations!.find((v) => v.skill === "Writing")!, reply, replyZh: undefined },
      ],
    };
  };
  const a = profileOf(
    0,
    "First Test Teacher",
    "Include a specific benefit, such as a calmer trip to school for families.",
  );
  const b = profileOf(
    3,
    "Second Test Teacher",
    "Think about your journey to school. What would change about your route?",
  );
  try {
    for (const [index, profile] of [a, b].entries()) {
      const headers = session("example-author-" + index);
      const data = { profile, consent: true, version: null };
      const invalid = await request.post("/api/applications", {
        headers,
        data: {
          ...data,
          profile: {
            ...profile,
            demonstrations: [
              { ...profile.demonstrations[0], reply: "Visit https://example.test to buy a lesson." },
            ],
          },
        },
      });
      expect(invalid.status()).toBe(400);
      const saved = await request.post("/api/applications", { headers, data });
      expect(saved.status()).toBe(201);
      const { account } = await (await request.get("/api/account", { headers })).json();
      const { id, submitted: version } = account.application;
      const before = await (await request.get("/api/catalog")).json();
      expect(before.teachers.some((t: { id: string }) => t.id === id)).toBe(false);
      await page.setExtraHTTPHeaders(reviewer);
      await page.goto("/?reload=" + index + "&lang=zh#review");
      await expect(
        page.locator(".published-replies").filter({ hasText: profile.demonstrations[0].reply }),
      ).toBeVisible();
      const savedReview = await request.patch("/api/applications", {
        headers: reviewer,
        data: { id, version, action: "approve" },
      });
      expect(savedReview.status()).toBe(200);
      applications.push({ id, version });
    }
    await page.setExtraHTTPHeaders({});
    await page.goto("/?lang=zh#home");
    await expect(page.locator(".reply-meta")).toContainText("入驻老师提供的讲解");
    await expect(page.locator(".reply-meta")).toContainText("两份讲解均展示英文原文");
    await expect(page.locator("#feedback")).not.toContainText("Test Teacher");
    await expect(page.locator("#feedback")).toContainText(a.demonstrations[0].reply);
    await expect(page.locator("#feedback")).toContainText(b.demonstrations[0].reply);
    await button(page, "先不选，看看两位老师").click();
    await expect(page.locator(".reply-teachers")).toContainText("First Test Teacher");
    await expect(page.locator(".reply-teachers")).toContainText("Second Test Teacher");
    await page.setExtraHTTPHeaders(session("example-author-0"));
    const loaded = page.waitForResponse((r) => r.url().endsWith("/api/account"));
    await page.goto("/?signed=1&lang=en#home");
    await loaded;
    await expect(page.locator(".reply-meta")).toContainText("fictional teachers");
    await expect(page.locator("#feedback")).not.toContainText(a.demonstrations[0].reply);
    await page.evaluate((goals) => localStorage.setItem("bw.plan", JSON.stringify(goals)), demoGoals);
    await page.goto("/?signed=1&view=plan&lang=en#plan");
    await expect(page.locator(".top-match")).toContainText("Second Test Teacher");
    await expect(page.locator(".plan-comparison")).toHaveCount(0);
  } finally {
    for (const app of applications)
      await request.patch("/api/applications", { headers: reviewer, data: { ...app, action: "pause" } });
  }
});

test("a visitor can open the author’s profile, price one lesson and compare the same two saved teachers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/?lang=en#home");
  await button(page, "Reveal both without choosing").click();
  await page.getByRole("button", { name: /Daniel Brooks.*Profile and times/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Daniel Brooks");
  await button(page, "Try booking").click();
  await expect(page.getByRole("dialog")).toContainText("$25");
  await expect(page.locator(".booking-kind")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".reply-teachers")).toBeVisible();
  expect(await plan(page)).toBeNull();
  await page.goto("/?lang=en#teachers");
  for (const name of ["Ellie Parker", "Daniel Brooks"]) await button(page, "Save " + name).click();
  await page.goto("/?lang=en#saved");
  await button(page, "Compare saved").click();
  await page.locator(".pair-examples summary").click();
  const block = page.locator(".pair-explanations");
  await expect(block).toContainText("cycle lanes");
  await expect(block).toContainText("Ellie Parker");
  await expect(block).toContainText("Daniel Brooks");
  await page.locator(".pair-examples").getByRole("button", { name: "Speaking", exact: true }).click();
  await expect(block).toContainText("neighbourhood");
  await toggle(page);
  await expect(block).toContainText("示范讲解");
  await fits(page);
  await audit(page);
  await page.getByRole("button", { name: /查看时间.*Ellie Parker/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Ellie Parker");
});

const proposedSchedule = async (page: Page, scope: string, expand = true) => {
  const list = page.locator(scope + " .course-dates");
  if (expand) await list.locator("summary").click();
  const rows = list.locator("time");
  await expect(rows).toHaveCount(12);
  return rows.evaluateAll((times) => times.map((t) => (t as HTMLTimeElement).dateTime));
};

test("Maya can undo her first blind comparison in either language without saving a plan", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 320, height: 710 });
  await page.goto(offline + "?lang=zh#demo");
  const tryIt = button(page, "体验讲解盲选");
  await expect(tryIt).toBeInViewport();
  await tryIt.click();
  await button(page, "我喜欢 B 的讲解").click();
  await button(page, "应用偏好并更新匹配").click();
  await expect(page.locator(".undo-plan")).toContainText(/384.*300/);
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await toggle(page);
  await button(page, "Undo change").click();
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  await expect(page.locator(".top-match")).toContainText("$384");
  await expect(page.locator(".undo-plan")).toHaveCount(0);
  await expect(page.locator(".plan-comparison")).not.toContainText("Guided questions");
  expect(await plan(page)).toBeNull();
  await fits(page);
});

async function beforeRefresh(page: Page, time: string, goals: typeof exampleGoals) {
  await page.context().setOffline(true);
  await page.clock.install({ time: new Date(time) });
  await page.goto(offline);
  await page.evaluate((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), {
    ...goals,
    zone: "America/Chicago",
  });
  await page.goto(offline + "?lang=en#plan");
}

test("an availability refresh cannot substitute another teacher for a selected course", async ({
  page,
}) => {
  await beforeRefresh(page, "2027-03-05T08:59:40Z", demoGoals);
  await button(page, "Compare course options").click();
  const offer = page.locator(".course-choice").filter({ hasText: "Lighter week" });
  await expect(offer).toContainText("Daniel Brooks");
  await expect(offer).toContainText("$400");
  await offer.click();
  await within(page);
  await within(page);
  await expect(offer).toHaveAttribute("aria-pressed", "true");
  await page.clock.fastForward(61000);
  await expect(offer).toContainText("Ellie Parker");
  await expect(offer).toContainText("$512");
  await expect(offer).toHaveAttribute("aria-pressed", "false");
  await expect(button(page, "Use this plan")).toBeDisabled();
  await expect(page.locator(".choice-preview")).toContainText("Availability changed");
  await offer.click();
  await button(page, "Use this plan").click();
  await expect.poll(async () => (await plan(page)).minutes).toBe(15);
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
});

test("an availability refresh cannot substitute an answer to the teaching preference question", async ({
  page,
}) => {
  await beforeRefresh(page, "2027-03-06T06:59:40Z", {
    ...exampleGoals,
    focus: ["Speaking"],
    budget: 0,
    when: "Afternoon",
  });
  await button(page, "Help me choose").click();
  const first = page.locator(".decision-answers button").first();
  await expect(first).toContainText("Mock interviews");
  await first.click();
  await expect(button(page, "Use my answer")).toBeEnabled();
  await page.clock.fastForward(61000);
  await expect(first).toContainText("Structured homework");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(button(page, "Use my answer")).toBeDisabled();
  await within(page);
  await expect(page.locator(".decision-result")).toContainText("可约时间");
  await within(page);
  await first.click();
  await button(page, "Use my answer").click();
  await expect.poll(async () => (await plan(page)).methods).toEqual(["homework"]);
});

test("a disappearing tie keeps the dialog open until the learner returns to the latest matches", async ({
  page,
}) => {
  await beforeRefresh(page, "2027-03-06T02:59:40Z", {
    ...exampleGoals,
    budget: 0,
    when: "Morning",
  });
  await button(page, "Help me choose").click();
  await page.locator(".decision-answers button").first().click();
  await page.clock.fastForward(61000);
  await expect(page.locator("dialog[open]")).toContainText("Availability changed");
  await expect(button(page, "Use my answer")).toHaveCount(0);
  await button(page, "Review matches").click();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  expect((await plan(page)).methods).toBeUndefined();
});

test("an availability refresh cannot change an open question or rescore the answer", async ({
  page,
}) => {
  await beforeRefresh(page, "2027-03-06T03:59:40Z", {
    ...exampleGoals,
    focus: [],
    budget: 0,
    when: "Morning",
  });
  await page.locator(".path-panel .check-link").click();
  const question = page.locator(".diagnostic .exercise-context");
  await expect(question).toContainText("travel to work");
  await page.locator(".diagnostic .practice-options button").last().click();
  const feedback = page.locator(".diagnostic .practice-feedback");
  await expect(feedback).toContainText("That’s right");
  // A new shortlist now favors a different skill with a different answer key.
  await page.clock.fastForward(61000);
  await within(page);
  await expect(question).toContainText("travel to work");
  await expect(feedback).toContainText("答对了");
  await within(page);
  await button(page, "Next question").click();
  for (let i = 0; i < 3; i++) await button(page, "Skip question").click();
  await expect(page.locator(".observations")).toContainText("1 of 1 correct");
  await button(page, "Update my match").click();
  await expect
    .poll(async () => (await plan(page)).evidence)
    .toEqual([
      { item: "commute", correct: true },
      { item: expect.any(String), correct: null },
      { item: expect.any(String), correct: null },
      { item: expect.any(String), correct: null },
    ]);
});

test("the proposal replays the published rankings and dates without changing a personal calendar", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 320, height: 740 });
  // Chicago's upcoming clock change puts Daniel ahead of Ellie on this date.
  // The presenter should still see the proposal's Singapore example.
  await page.clock.setFixedTime(new Date("2027-03-04T13:00:00Z"));
  const personal = { ...demoGoals, zone: "America/Chicago" };
  await page.goto(offline);
  await page.evaluate((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), personal);
  await page.goto(offline + "?lang=zh&replay=proposal#demo");
  await expect(page.locator(".replay-clock")).toContainText("新加坡");
  await button(page, "体验讲解盲选").click();
  await button(page, "我喜欢 B 的讲解").click();
  const replies = page.locator("dialog .reply-score");
  await expect(replies.first()).toContainText(/83.*83/);
  await expect(replies.last()).toContainText(/81.*87/);
  await within(page);
  await expect(page).toHaveURL(/replay=proposal/);
  await expect(page.locator(".choice-impact")).toContainText("$84");
  await button(page, "Apply to my matches").click();
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await button(page, "Undo change").click();
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  const date = page.locator(".roadmap .possible-time").first();
  await expect(date).toHaveAttribute("datetime", /^2026-12/);
  await fits(page);
  await page.locator(".try-focus").click();
  await page.locator(".lesson-topic select").selectOption("argument");
  await button(page, "Compare lesson feedback").click();
  await button(page, "I prefer B").click();
  const authors = page.locator(".lesson-authors > div");
  await expect(authors.first()).toContainText("Ellie Parker");
  await expect(authors.last()).toContainText("Anika Mehta");
  await authors.last().getByRole("button").click();
  await page.locator("dialog .dialog-bottom .primary").click();
  await button(page, "Review booking").click();
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await expect(page.locator(".replay-clock")).toContainText("13 Dec 2026");
  await button(page, "Accept request").click();
  await button(page, "Confirm lesson").click();
  await expect(page.getByRole("link", { name: "See student update" })).toBeVisible();
  await button(page, "Exit demo").click();
  await expect(page.locator(".replay-clock")).toHaveCount(0);
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await expect(date).toHaveAttribute("datetime", /^2027-03/);
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await expect(page.locator(".replay-clock")).toHaveCount(0);
  expect(await plan(page)).toEqual(personal);
  await page.goto(offline + "?lang=en#demo");
  await button(page, "See Maya’s matches").click();
  await expect(date).toHaveAttribute("datetime", /^2027-03/);
  await expect(page.locator(".replay-clock")).toHaveCount(0);
});

test("the same twelve proposed instants, editable notes and first lesson reach both sides on a small phone", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await context.setOffline(true);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(offline + "?lang=en#demo");
  await button(page, "See Maya’s matches").click();
  const openDates = page.locator(".plan-dates-link");
  await openDates.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".dates-dialog time")).toHaveCount(12);
  await page.keyboard.press("Escape");
  await expect(openDates).toBeFocused();
  await page.keyboard.press("Enter");
  const first = await proposedSchedule(page, "dialog", false);
  expect(
    await page
      .locator(".roadmap .possible-time")
      .evaluateAll((rows) => rows.map((t) => t.getAttribute("datetime"))),
  ).toEqual(first);
  const local = await page.locator("dialog time").first().innerText();
  await expect(page.locator(".dates-overview")).toBeVisible();
  await button(page, "Teacher time").click();
  expect(await page.locator("dialog time").first().innerText()).not.toEqual(local);
  await within(page);
  await expect(page.locator(".dates-note")).toContainText("仅预约首节课");
  expect(await proposedSchedule(page, "dialog", false)).toEqual(first);
  await fits(page);
  await audit(page);
  await button(page, "选择此首课时间").click();
  await expect(page.locator(".booking-kind button").last()).toHaveAttribute("aria-pressed", "true");
  expect(await proposedSchedule(page, "dialog")).toEqual(first);
  await within(page);
  await page.locator(".booking-kind button").first().click();
  await expect(page.locator("dialog .course-dates")).toHaveCount(0);
  await page.locator(".booking-kind button").last().click();
  await page.locator(".lesson-preview summary").click();
  const steps = page.locator(".session-outline li");
  await expect(steps).toHaveCount(4);
  const agenda = await steps.allInnerTexts();
  await expect(steps.locator("span")).toHaveText(["5 min", "10 min", "25 min", "10 min"]);
  await fits(page);
  await audit(page);
  await page.locator(".lesson-preview summary").click();
  await page.locator(".date-picker button[aria-pressed=false]").first().click();
  await expect(button(page, "Review booking")).toBeDisabled();
  await expect(page.locator("dialog .course-dates")).toHaveCount(0);
  await page.locator(".time-options button").first().click();
  const changed = await proposedSchedule(page, "dialog");
  expect(changed[0]).not.toBe(first[0]);
  await button(page, "Review booking").click();
  expect(await proposedSchedule(page, "dialog")).toEqual(changed);
  await page.locator("dialog .course-dates summary").click();
  await page.locator("dialog .lesson-note .text-link").click();
  const note = page.locator(".lesson-note textarea");
  await expect(note).toHaveValue("");
  await button(page, "Chinese draft").press("Enter");
  await expect(note).toBeFocused();
  const chinese = await note.inputValue();
  expect(chinese).toMatch(/[\u4e00-\u9fff]/);
  await within(page);
  await expect(note).toHaveValue(chinese);
  await button(page, "移除草稿").click();
  await expect(note).toHaveValue("");
  await button(page, "英文草稿").click();
  const personal = (await note.inputValue()) + " 请给一个例子。";
  await note.fill(personal);
  await expect(note).toHaveValue(personal);
  await expect(page.locator(".draft-choices")).toHaveCount(0);
  await within(page);
  await expect(note).toHaveValue(personal);
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await expect(page.locator(".shared-lesson-note")).toContainText(personal);
  expect(await proposedSchedule(page, ".reservation")).toEqual(changed);
  await page.locator(".reservation .course-dates summary").click();
  await page.locator(".learning-brief summary").click();
  await page.locator(".outline-toggle").click();
  await expect(steps).toHaveCount(4);
  expect(await steps.allInnerTexts()).toEqual(agenda);
  await button(page, "Accept request").click();
  await page.locator(".decision-confirm .lesson-note .text-link").click();
  await button(page, "English draft").press("Enter");
  await expect(note).toBeFocused();
  const reply = await note.inputValue();
  expect(reply.length).toBeGreaterThan(15);
  await toggle(page);
  await expect(note).toHaveValue(reply);
  await fits(page);
  await audit(page);
  await toggle(page);
  await button(page, "Confirm lesson").click();
  await page.getByRole("link", { name: "See student update" }).click();
  await expect(page.locator("#lessons .preparation")).toContainText(reply);
  expect(await proposedSchedule(page, "#lessons")).toEqual(changed);
  await expect(page.locator("#lessons .dates-note")).toContainText(
    "Confirm the later lessons separately",
  );
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(
    personal,
  );
  await fits(page);
});

test("the week-five example follows a bilingual presenter into the student plan and can be reset", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto(offline + "?lang=en#lab");
  await page.getByRole("button", { name: /Weekly schedule/ }).click();
  await button(page, "Mon + Wed").click();
  const lead = await page.locator(".lab-result.changed h3").innerText();
  await button(page, "Week 5 off").click();
  const counts = page.locator(".lab-week-check");
  await expect(counts.locator("li")).toHaveCount(6);
  await expect(counts.locator(".falls-short")).toHaveCount(1);
  await expect(counts.locator(".falls-short")).toContainText("Week 5");
  await expect(page.locator(".lab-result:not(.changed) h3")).toHaveText(lead);
  const newTeacher = await page.locator(".lab-result.changed h3").innerText();
  expect(newTeacher).not.toBe(lead);
  await toggle(page);
  await expect(counts.locator(".falls-short")).toContainText("第 5 周");
  await expect(button(page, "第五周休假")).toHaveAttribute("aria-pressed", "true");
  await fits(page);
  await audit(page);
  await button(page, "查看这份学习计划").click();
  await expect(page.locator(".top-match h3")).toHaveText(newTeacher);
  await page.locator(".plan-dates-link").click();
  await expect(page.locator(".dates-dialog time")).toHaveCount(12);
  await page.keyboard.press("Escape");
  await toggle(page);
  await button(page, "Reset demo").click();
  await button(page, "See Maya’s matches").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  expect(await plan(page)).toBeNull();
});
