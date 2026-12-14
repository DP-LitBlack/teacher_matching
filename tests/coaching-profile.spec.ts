import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { questions, skillOf } from "../lib/questions";
import { answerFeedback } from "../lib/answer-feedback";

test.use({ reducedMotion: "reduce" });
const file = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const language = (page: Page) => page.locator("header .language-switch").click();
const stored = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan") || "null"));
const draft = (page: Page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem("bw.quiz") || "null"));

async function assess(page: Page) {
  const checks = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    checks.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
}
async function open(page: Page, focus: number[], url = "/") {
  await page.goto(url + "?lang=en#quiz");
  await page.getByRole("button", { name: /IELTS Academic/ }).click();
  await button(page, "Continue").click();
  await page.getByLabel("Current band", { exact: true }).selectOption("6");
  await button(page, "Continue").click();
  for (const i of focus) await page.locator(".focus-choices .choice").nth(i).click();
  await button(page, "Continue").click();
  await expect(page.locator(".quick-meta")).toContainText("Question 1 of 2");
}
async function answer(page: Page, correct: boolean) {
  const context = await page.locator(".quick-source").innerText();
  const q = questions.find((q) => q.context === context)!;
  expect(q).toBeDefined();
  const i = correct ? q.answer : (q.answer + 1) % 3;
  await page.locator(".quick-round .practice-options button").nth(i).click();
  await expect(page.locator(".practice-feedback")).toContainText(answerFeedback(q, i, false));
  return { q, i };
}
test("an IELTS miss gets a fresh example, survives a bilingual resume and never persists the selected distractor", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 730 });
  await open(page, [1, 0]);
  await expect(button(page, "Next question")).toBeDisabled();
  await assess(page);
  const { q, i } = await answer(page, false);
  expect(skillOf(q)).toBe("Writing");
  await language(page);
  await expect(page.locator(".practice-feedback")).toContainText(answerFeedback(q, i, true));
  await expect(page.locator(".quick-source")).toHaveText(q.context);
  await language(page);
  await assess(page);
  await button(page, "Next question").click();
  await expect(page.locator(".quick-note")).toContainText("same technique");
  const nextText = await page.locator(".quick-source").innerText();
  const next = questions.find((q) => q.context === nextText)!;
  expect(next.id).not.toBe(q.id);
  expect(next.topic).toBe(q.topic);
  await expect
    .poll(async () => (await draft(page))?.round)
    .toEqual({ page: 1, items: [{ item: q.id, correct: false }, { item: next.id }] });
  await page.reload();
  await expect(page.locator(".quick-source")).toHaveText(nextText);
  await answer(page, true);
  await button(page, "Compare styles").click();
  await expect(page.locator(".coach-picks button")).toHaveCount(3);
  await expect(button(page, "Use this style")).toBeDisabled();
  await page.locator(".coach-picks button").nth(1).click();
  await assess(page);
  await button(page, "Save & exit").click();
  await page.locator(".hero-actions .primary").click();
  await expect(page.locator(".coach-picks button").nth(1)).toHaveAttribute("aria-pressed", "true");
  await button(page, "Use this style").click();
  await button(page, "8 weeks").click();
  await button(page, "Written corrections").click();
  await button(page, "Continue").click();
  await expect(page.locator(".quiz-style")).toContainText("The Analyst");
  await button(page, "Up to $35").click();
  await button(page, "See my matches").click();
  const profile = page.locator(".coaching-profile");
  await expect(profile).toContainText("The Analyst");
  await expect(profile).toContainText("Worth another try");
  await expect(profile).not.toContainText("Practise first");
  const saved = await stored(page);
  expect(saved).toMatchObject({
    evidence: [
      { item: q.id, correct: false },
      { item: next.id, correct: true },
    ],
    feedbackStyle: { skill: "Writing", style: "guide" },
    methods: ["marking"],
  });
  expect(await draft(page)).toBeNull();
  await button(page, "See the evidence").click();
  await expect(profile.locator(".profile-compare")).toHaveCount(2);
  await expect(profile).toContainText("No extra weight from the check");
  await profile.locator(".profile-observation summary").first().click();
  await expect(profile).toContainText(q.choices[q.answer]);
  await assess(page);
  await language(page);
  await expect(profile).toContainText("反思推理型");
  await expect(profile).toContainText("提问引导");
  await expect(profile).toContainText("两次结果相抵");
  await expect(profile).toContainText(q.context);
  expect(await stored(page)).toEqual(saved);
  await language(page);
  await button(page, "Adjust coaching preferences").click();
  await page.getByLabel("Writing · Explanation style").selectOption("drill");
  await expect(page.locator(".refine-style")).toContainText("The Planner");
  expect(await stored(page)).toEqual(saved);
  await button(page, "Apply changes").click();
  await expect(profile).toContainText("The Planner");
  await button(page, "Undo change").click();
  await expect(profile).toContainText("The Analyst");
  expect(await stored(page)).toEqual(saved);
});

test("success opens a second priority, and skipping a style keeps both answers without a type", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, [2, 3], file);
  const first = await answer(page, true);
  expect(skillOf(first.q)).toBe("Reading");
  await button(page, "Next question").click();
  const second = await answer(page, false);
  expect(skillOf(second.q)).toBe("Listening");
  await button(page, "Compare styles").click();
  await expect(page.locator(".quick-meta")).toContainText("Listening");
  await button(page, "Back").click();
  await expect(page.locator(".quick-source")).toHaveText(second.q.context);
  await expect(page.locator(".quick-round .practice-options button[aria-pressed=true]")).toHaveCount(1);
  await button(page, "Compare styles").click();
  await button(page, "Use my answers without a style preference").click();
  await button(page, "Continue").click();
  await button(page, "See my matches").click();
  const card = page.locator(".coaching-profile");
  await expect(card).toContainText("Practice snapshot");
  await expect(card).toContainText("Possible gap");
  await button(page, "See the evidence").click();
  await expect(card.locator(".profile-observation")).toHaveCount(2);
  await expect(card).toContainText("One miss");
  const saved = await stored(page);
  expect(saved.feedbackStyle).toBeUndefined();
  expect(saved.evidence).toEqual([
    { item: first.q.id, correct: true },
    { item: second.q.id, correct: false },
  ]);
  await page.reload();
  await expect(card).toContainText("Possible gap");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
});

test("the direct Maya walkthrough is isolated and shows what guided coaching changes", async ({
  page,
}) => {
  await page.goto(file + "?lang=en&replay=proposal#demo");
  const start = await stored(page);
  await page.locator(".demo-quick").click();
  await expect(page.locator(".quick-source")).toBeVisible();
  await answer(page, false);
  await button(page, "Next question").click();
  await answer(page, true);
  await button(page, "Compare styles").click();
  await page.locator(".coach-picks button").nth(1).click();
  await button(page, "See my matches").click();
  await expect(page.locator(".coaching-profile")).toContainText("The Investigator");
  await expect(page.locator(".profile-proof")).toContainText("+6 fit points");
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await button(page, "See the evidence").click();
  await page.locator(".profile-sample summary").click();
  await expect(page.locator(".profile-sample")).toContainText("cycle lanes");
  await expect(page.locator(".profile-compare").last()).toContainText("$300 for 12 lessons");
  await expect(page.locator(".profile-signal")).toContainText("got the follow-up right");
  await language(page);
  await expect(page.locator(".profile-type")).toContainText("提问探索型");
  await language(page);
  await button(page, "Try booking with Daniel").click();
  await button(page, "Review booking").click();
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await page.locator(".learning-brief > summary").click();
  await expect(page.locator(".brief-practice")).toContainText("Check a fresh example without hints");
  await expect(page.locator(".brief-practice")).not.toContainText("budget");
  await language(page);
  await expect(page.locator(".brief-practice")).toContainText("看完讲解后答对了第二题");
  await expect(page.locator(".brief-style").first()).toContainText("提问引导");
  expect(await stored(page)).toEqual(start);
  expect(await draft(page)).toBeNull();
});

test("a learner can abandon a round, retake it, and remove its effect without changing any score", async ({
  page,
}) => {
  await open(page, [1]);
  await answer(page, true);
  await button(page, "Skip practice").click();
  await button(page, "Back").click();
  await expect(page.locator(".quick-round")).toHaveCount(0);
  await page.locator(".quiz-card .check-link").click();
  await answer(page, false);
  await button(page, "Next question").click();
  await answer(page, false);
  await button(page, "Compare styles").click();
  await page.locator(".coach-picks button").nth(1).click();
  await button(page, "Use this style").click();
  await button(page, "Continue").click();
  await button(page, "See my matches").click();
  await expect(page.locator(".profile-signal")).toContainText("You missed both examples");
  const plan = await stored(page);
  await button(page, "Remove results").click();
  await expect(page.locator(".profile-signal")).toContainText("No practice answers yet");
  const after = await stored(page);
  expect(after).toEqual({ ...plan, evidence: undefined });
  expect(after.current).toBe(6);
  await button(page, "Clear style preference").click();
  await expect(page.locator(".coaching-profile")).toHaveCount(0);
});

test("the leading specialist and the alternative with the preferred style are both inspectable", async ({
  page,
}) => {
  await page.goto(file + "?lang=en&replay=proposal#demo");
  await page.locator(".demo-quick").click();
  await answer(page, false);
  await button(page, "Next question").click();
  await answer(page, false);
  await button(page, "Compare styles").click();
  await page.locator(".coach-picks button").nth(1).click();
  await button(page, "See my matches").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  const proof = page.locator(".profile-proof");
  await expect(proof).toContainText("essay development");
  await expect(proof).toContainText("different style");
  await button(page, "See the evidence").click();
  await expect(page.locator(".profile-alternative")).toContainText("Daniel Brooks");
  await expect(page.locator(".profile-shift")).toContainText("8 → 9 of 12");
  await button(page, "Compare Daniel · $25 per lesson").click();
  await expect(page.getByLabel("Compare against")).toHaveValue("daniel");
  await expect(page.locator(".match-breakdown")).toContainText("$300");
  await button(page, "Back to plan").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
});
