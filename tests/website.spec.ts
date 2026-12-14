import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { mockPlanSignIn } from "./sign-in";
import { availableSlots, scheduleOf, wallClock, dateKey } from "../lib/schedule";
import { examples } from "../lib/examples";
import { exampleGoals, demoGoals } from "../lib/model";

const pageButton = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const session = (name: string) => ({
  "oai-authenticated-user-id": "test-" + name,
  "oai-authenticated-user-email": name + "@example.test",
});

async function load(page: Page, route = "home") {
  if (page.url() !== "about:blank") await page.goto("about:blank");
  const ready = page.waitForResponse((r) => r.url().endsWith("/api/account"));
  await page.goto("/#" + route);
  await ready;
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.readyState === "complete");
}

async function checkLayout(page: Page) {
  const dimensions = await page.evaluate(() => {
    const dialog = document.querySelector("dialog[open]");
    return {
      page: document.body.scrollWidth - window.innerWidth,
      dialog: dialog ? dialog.scrollWidth - dialog.clientWidth : 0,
    };
  });
  expect(dimensions).toEqual({ page: 0, dialog: 0 });
}
async function audit(page: Page) {
  await page.evaluate(async () => {
    const transitions = document
      .getAnimations()
      .filter((a) => a.effect?.getTiming().iterations !== Infinity);
    await Promise.allSettled(transitions.map((a) => a.finished));
  });
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const details = report.violations.map((v) => [
    v.id,
    v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary]),
  ]);
  expect(details).toEqual([]);
}

test("match a student, save the plan, adjust the deadline, and remove it", async ({ page }) => {
  await load(page);
  await page.getByRole("link", { name: "Find my match" }).click();
  await expect(pageButton(page, "Continue")).toBeDisabled();
  await pageButton(page, /IELTS Academic/).click();
  await pageButton(page, "Continue").click();
  await page.getByLabel("Current band").selectOption("6");
  await page.getByLabel("Target band").selectOption("7");
  await pageButton(page, "Continue").click();
  await pageButton(page, /Writing/).click();
  await pageButton(page, /Speaking/).click();
  await expect(pageButton(page, /Reading/)).toBeDisabled();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Skip practice").click();
  await pageButton(page, "8 weeks").click();
  await pageButton(page, "2 lessons").click();
  await pageButton(page, "Back").click();
  await expect(pageButton(page, /Writing/)).toHaveAttribute("aria-pressed", "true");
  await pageButton(page, "Continue").click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Up to $35").click();
  await pageButton(page, "See my matches").click();
  await expect(page.locator(".plan-metrics")).toContainText("6 weeks");
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  await expect(page.locator(".top-match")).toContainText("$384");
  await page.reload();
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  await pageButton(page, "Edit answers").click();
  for (let i = 0; i < 3; i++) await pageButton(page, "Continue").click();
  await pageButton(page, "2 weeks").click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Up to $25").click();
  await pageButton(page, "See my matches").click();
  await expect(page.getByRole("heading", { name: "Exam sprint" })).toBeVisible();
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await expect(page.locator(".top-match")).toContainText("$100");
  await pageButton(page, "Remove plan").click();
  await pageButton(page, "Confirm removal").click();
  await expect(page.getByText("Find your starting point")).toBeVisible();
});

test("no score, flexible schedule and keyboard navigation work on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, "quiz");
  await checkLayout(page);
  await pageButton(page, /still deciding/).press("Enter");
  await pageButton(page, "Continue").click();
  await expect(page.getByText(/Your first lesson will include/)).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await checkLayout(page);
    await pageButton(page, "Continue").click();
    if (i === 1) await pageButton(page, "Skip practice").click();
  }
  await page.getByLabel("Preferred lesson time").selectOption("Evening");
  await pageButton(page, "See my matches").click();
  await expect(page.getByRole("heading", { name: "IELTS foundations" })).toBeVisible();
  await expect(page.locator(".top-match")).toContainText("Evening availability");
  await checkLayout(page);
});

test("teacher profiles, favorites, filters, and empty results", async ({ page }) => {
  await load(page);
  await pageButton(page, "Next teachers").click();
  await expect(pageButton(page, "Anika Mehta")).toBeVisible();
  await pageButton(page, "Previous teachers").click();
  await pageButton(page, "Save Ellie Parker").click();
  await page.getByRole("link", { name: /Saved teachers/ }).click();
  await expect(page.locator(".teacher-card")).toHaveCount(1);
  await page.reload();
  await pageButton(page, "Ellie Parker").click();
  await expect(page.getByRole("dialog")).toContainText("Sample teacher");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await pageButton(page, /Remove Ellie/).click();
  await pageButton(page, "Browse teachers").click();
  await page.getByLabel("Filter by test").selectOption("General Training");
  await page.getByLabel("Filter by skill").selectOption("Writing");
  await page.getByLabel("Maximum lesson price").selectOption("25");
  await page.getByLabel("Search teachers").fill("Hindi");
  await expect(page.locator(".teacher-card")).toHaveCount(1);
  await expect(page.locator(".teacher-card")).toContainText("Anika Mehta");
  await page.getByLabel("Search teachers").fill("Korean");
  await expect(page.getByText("No matches with these filters")).toBeVisible();
  await pageButton(page, "Clear filters").last().click();
  await expect(page.locator(".teacher-card")).toHaveCount(8);
});

for (const width of [320, 390, 768, 1366]) {
  test("guided demo stays isolated and replays at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
    const writes: string[] = [];
    const errors: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST") writes.push(r.url());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await load(page);
    await checkLayout(page);
    await page.evaluate((plan) => localStorage.setItem("bw.plan", JSON.stringify(plan)), {
      ...exampleGoals,
      target: 8,
    });
    await page.getByRole("link", { name: "Try demo" }).first().click();
    await checkLayout(page);
    await pageButton(page, "See Maya’s matches").click();
    await expect(page.getByText("Maya’s plan for", { exact: false })).toBeVisible();
    await checkLayout(page);
    await pageButton(page, /Try booking with Ellie/).click();
    await checkLayout(page);
    await pageButton(page, /Single lesson/).click();
    await expect(page.locator(".booking-bottom")).toContainText("$32 USD");
    await pageButton(page, /Full course/).click();
    await pageButton(page, "Later dates").click();
    await expect(pageButton(page, "Review booking")).toBeDisabled();
    await page.locator(".time-options button").last().click();
    await pageButton(page, "Review booking").click();
    await expect(page.getByRole("dialog")).toContainText("$384 USD");
    await checkLayout(page);
    await pageButton(page, "Confirm demo").click();
    await expect(page.getByText(/No time was reserved/)).toBeVisible();
    await checkLayout(page);
    await pageButton(page, "Replay demo").click();
    await pageButton(page, "Walk through the quiz").click();
    await expect(page.getByText("Demo quiz", { exact: false })).toBeVisible();
    await pageButton(page, "Back to demo").click();
    await pageButton(page, "Exit demo").click();
    await expect(page.getByRole("heading", { name: /See how they teach/ })).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!).target)).toBe(8);
    expect(writes).toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const offline of [true, false]) {
  test(
    "practice gives useful feedback and preserves the recommendation " +
      (offline ? "offline" : "online"),
    async ({ page, context }) => {
      if (offline) {
        await context.setOffline(true);
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href + "#demo");
      } else {
        await load(page, "demo");
      }
      await pageButton(page, "See Maya’s matches").click();
      const start = pageButton(page, "Try a 30-second exercise");
      await start.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toHaveAccessibleName("Writing practice");
      await expect(dialog).toContainText("both trends");
      await checkLayout(page);
      if (!offline) await audit(page);
      await pageButton(page, /most popular/).press("Enter");
      await expect(dialog).toContainText("Compare the final values");
      await expect(dialog.locator(".practice-feedback")).toBeInViewport();
      await pageButton(page, /Cycling doubled/).click();
      await expect(dialog).toContainText("That’s right");
      await checkLayout(page);
      if (!offline) await audit(page);
      await pageButton(page, "Try speaking").click();
      await expect(dialog).toHaveAccessibleName("Speaking practice");
      await expect(dialog.locator(".practice-feedback")).toHaveCount(0);
      await pageButton(page, /riverside path/).click();
      await expect(dialog).toContainText("That’s right");
      await checkLayout(page);
      await page.keyboard.press("Escape");
      await expect(start).toBeFocused();
      await expect(page.locator(".top-match")).toContainText("$384");
      await expect(page.locator(".plan-metrics")).toContainText("12 lessons");
      await start.click();
      await expect(page.getByRole("dialog")).toHaveAccessibleName("Writing practice");
      await pageButton(page, "Back to plan").click();
      await expect(dialog).toHaveCount(0);
    },
  );
}

test("WCAG checks across key student views", async ({ page }) => {
  await load(page);
  await audit(page);
  await page.getByRole("link", { name: "Find my match" }).click();
  await expect(page.getByText(/Which IELTS test/)).toBeVisible();
  await audit(page);
  await load(page, "demo");
  await pageButton(page, "See Maya’s matches").click();
  await audit(page);
  await pageButton(page, /Try booking with Ellie/).click();
  await audit(page);
});

for (const offline of [true, false]) {
  test(
    "teacher walkthrough shares Maya’s details without saving records" +
      (offline ? " offline" : " online"),
    async ({ page, context }) => {
      const network: string[] = [];
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => {
        if (r.method() !== "GET" || (offline && r.url().startsWith("http"))) network.push(r.url());
      });
      if (offline) {
        await context.setOffline(true);
        await page.goto(pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href);
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(() => page.locator(".hero-art").evaluate((e: HTMLImageElement) => e.naturalWidth))
          .toBe(2079);
        await page.getByRole("link", { name: "Try demo" }).first().click();
      } else {
        await page.setViewportSize({ width: 390, height: 844 });
        await load(page, "demo");
      }
      await pageButton(page, "See Maya’s matches").click();
      await pageButton(page, "Try booking with Ellie").click();
      await pageButton(page, "Review booking").click();
      await pageButton(page, "Confirm demo").click();
      await pageButton(page, "See the teacher side").click();
      await expect(page.locator(".reservation")).toContainText("Maya");
      await expect(page.locator(".reservation")).toContainText("$384 USD");
      await page.getByText("View learning brief").click();
      await expect(page.locator(".learning-brief")).toContainText("8 lessons");
      await expect(page.locator(".learning-brief")).toContainText("Written corrections");
      await checkLayout(page);
      await checkLayout(page);
      await pageButton(page, "Accept request").click();
      await pageButton(page, "Confirm lesson").click();
      await expect(page.locator(".status-accepted")).toHaveText("Accepted");
      await pageButton(page, "Preview application").click();
      await checkLayout(page);
      await pageButton(page, "Continue").click();
      await checkLayout(page);
      await pageButton(page, "Continue").click();
      await checkLayout(page);
      await page.getByRole("checkbox").check();
      await pageButton(page, "Try submitting").click();
      await expect(page.getByText("Practice application complete")).toBeVisible();
      await pageButton(page, "Exit demo").click();
      await expect(page.locator(".hero")).toBeVisible();
      expect(network).toEqual([]);
      expect(errors).toEqual([]);
    },
  );
}

test("mobile navigation, FAQ and a saved plan work through the offline file", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href);
  await pageButton(page, "Open menu").click();
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Find teachers" })
    .click();
  await pageButton(page, "Open menu").click();
  await page.getByRole("navigation", { name: "Main" }).getByText("How it works").click();
  await expect(page.locator("#how-it-works")).toBeInViewport();
  await page.getByText("How much does it cost?").click();
  await expect(page.getByText(/The quiz and your study plan are free/)).toBeVisible();
  await page.getByRole("link", { name: "Get my study plan" }).click();
  await pageButton(page, /IELTS Academic/).click();
  for (let i = 0; i < 3; i++) await pageButton(page, "Continue").click();
  await pageButton(page, "Skip practice").click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "See my matches").click();
  await expect(page.locator(".plan-metrics")).toContainText("8 lessons");
  await page.reload();
  await expect(page.locator(".plan-metrics")).toContainText("8 lessons");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".plan-metrics")).toBeVisible();
  await expect(page.locator(".week .unit")).toHaveCount(8);
  await expect(page.locator(".week .unit").last()).toBeVisible();
  await expect(page.getByText(/Listen to a booking conversation/).first()).toBeVisible();
  await expect(page.locator(".site-header")).not.toBeVisible();
});

test("accessibility checks include mobile directory and teacher onboarding", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, "teachers");
  await audit(page);
  await pageButton(page, "Ellie Parker").click();
  await audit(page);
  await pageButton(page, "Close").click();
  await load(page, "teacher-demo");
  await audit(page);
  await pageButton(page, "Preview application").click();
  await audit(page);
  await pageButton(page, "Continue").click();
  await audit(page);
  await pageButton(page, "Continue").click();
  await audit(page);
});

async function openExample(page: Page) {
  await load(page, "demo");
  await pageButton(page, "See Maya’s matches").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
}
test("same overall score changes the teacher, lesson split and price with a full explanation", async ({
  page,
}) => {
  await openExample(page);
  const dialog = page.getByRole("dialog");
  await pageButton(page, "Compare teachers").click();
  await expect(dialog.locator(".comparison-reason")).toContainText("$84");
  await expect(dialog.locator(".score-factors details")).toHaveCount(5);
  await expect(dialog.locator(".sensitivity")).toContainText("of 8 trials");
  await audit(page);
  await dialog.getByLabel("Compare against").selectOption("");
  await expect(dialog).toHaveAccessibleName("Why this match?");
  await dialog.getByText("Teaching approach", { exact: false }).first().click();
  await expect(dialog).toContainText("written corrections");
  await pageButton(page, "Back to plan").click();
  await pageButton(page, "Speaking 5.0").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await expect(page.locator(".top-match .quote")).toContainText("$300");
  await expect(page.locator(".path-table tbody tr").first()).toContainText("Speaking");
  await expect(page.locator(".path-table tbody tr").first().locator("td").last()).toHaveText("7");
  await pageButton(page, /How this reaches band/).click();
  await expect(dialog.locator(".score-equation")).toContainText("Overall band 7.0");
  await expect(dialog).toContainText("6.75");
  await pageButton(page, "Back to plan").click();
  await pageButton(page, "Writing 5.0").click();
  await pageButton(page, "Lower cost").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await pageButton(page, "Best fit").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
});

test("mobile diagnostic follows a miss, exposes feedback, previews a rerank and can be undone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExample(page);
  const dialog = page.getByRole("dialog");
  const answer = async (index: number, i: number) => {
    await dialog.locator(".practice-options button").nth(index).click();
    await expect(dialog.locator(".practice-feedback")).toBeVisible();
    await pageButton(page, i === 3 ? "Review results" : "Next question").click();
  };
  await pageButton(page, /Try a four-question/).click();
  await audit(page);
  await answer(0, 0);
  await expect(dialog.locator(".check-heading")).toContainText("Follow-up");
  await expect(dialog).toContainText("extending library hours");
  await expect(dialog).toContainText("Task 2 · Task response");
  await dialog.locator(".practice-options button").first().click();
  await checkLayout(page);
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await pageButton(page, /Try a four-question/).click();
  for (const [i, v] of [1, 1, 0, 1].entries()) await answer(v, i);
  await expect(dialog).toContainText("Repeated difficulty");
  await expect(dialog.locator(".check-compare")).toContainText("Daniel Brooks");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Update my match").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await expect(page.locator(".signals-applied")).toContainText("0/2");
  await pageButton(page, "Remove results").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  await pageButton(page, /Try a four-question/).click();
  for (let i = 0; i < 4; i++) await pageButton(page, "Skip question").click();
  await expect(dialog).toContainText("No responses to use");
  await pageButton(page, "Keep my answers").click();
  await expect(page.locator(".signals-applied")).toHaveCount(0);
});

test("course comparison is reversible and only applies the selected offer", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await openExample(page);
  await pageButton(page, "Compare course options").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("12 combinations");
  await expect(dialog.locator(".course-choice")).toHaveCount(3);
  await expect(pageButton(page, "Use this plan")).toBeDisabled();
  await pageButton(page, /Save \$84/).click();
  await expect(dialog.locator(".choice-preview")).toContainText("Lower cost");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Use this plan").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await pageButton(page, "Undo change").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  await pageButton(page, "Compare course options").click();
  await pageButton(page, /Earlier finish/).click();
  await pageButton(page, "Use this plan").click();
  await expect(page.locator(".plan-metrics")).toContainText("4 weeks");
  await expect(page.locator(".top-match")).toContainText("$384");
  await expect(page.locator(".week")).toHaveCount(4);
  await expect(page.locator(".week .unit")).toHaveCount(12);
  await pageButton(page, "Try booking with Ellie").click();
  await expect(dialog).toContainText("12 lessons");
  await checkLayout(page);
});

test("a required section is visible above the overall goal and the score editor is accessible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await openExample(page);
  await pageButton(page, "Edit scores").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Current band")).toBeDisabled();
  await dialog.getByLabel("Minimum in every section").selectOption("");
  for (const [s, v] of Object.entries({
    Reading: "5.5",
    Writing: "8.5",
    Speaking: "8",
    Listening: "8",
  })) {
    await dialog.getByLabel(s + " last score").selectOption(v);
  }
  await dialog.getByLabel("Reading minimum").selectOption("7");
  await expect(dialog.getByLabel("Current band")).toHaveValue("7.5");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Apply changes").click();
  await expect(page.locator(".skill-context")).toContainText("Reading is 1.5 bands below");
  await expect(page.locator(".path-table tbody tr").first()).toContainText("Reading");
  await pageButton(page, "Refine match").click();
  await dialog.getByRole("button", { name: "Developing my argument" }).click();
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Schedule & price").click();
  await checkLayout(page);
  await audit(page);
});

test("one day cannot book a two-day pace and no-match recovery needs explicit selection", async ({
  page,
}) => {
  await openExample(page);
  await pageButton(page, "Refine match").click();
  await pageButton(page, "Schedule & price").click();
  await pageButton(page, "Mon").click();
  await expect(page.getByRole("dialog")).toContainText("Single lesson");
  await pageButton(page, "Apply changes").click();
  await expect(page.locator(".top-match")).toContainText("Single lesson only");
  await pageButton(page, /Allow any day/).click();
  await expect(page.locator(".top-match .quote")).toContainText("$384");
  await pageButton(page, "Refine match").click();
  await pageButton(page, "Schedule & price").click();
  await page.getByLabel("Whole course").fill("210");
  await pageButton(page, "Apply changes").click();
  await expect(page.locator(".no-match")).toBeVisible();
  await expect(page.locator(".page-heading")).toContainText("$210 total limit");
  await expect(page.locator(".recover")).toContainText("Short sprint · 8 of 12 suggested lessons");
  await pageButton(page, /Try one lesson a week/).click();
  await expect(page.locator(".top-match")).toContainText("8 of 12 suggested lessons");
  await pageButton(page, "Try booking with Daniel").click();
  await expect(pageButton(page, /Short sprint/)).toContainText("$200");
  await expect(pageButton(page, /Full course/)).toHaveCount(0);
  await pageButton(page, "Review booking").click();
  await expect(page.getByRole("dialog")).toContainText("8 of the 12 suggested lessons");
  await page.keyboard.press("Escape");
  await pageButton(page, "Undo change").click();
  await expect(page.locator(".page-heading")).toContainText("$210 total limit");
  await page.locator(".recover button").filter({ hasText: "overall" }).click();
  await expect(page.locator(".top-match .quote")).toContainText("$240");
  await expect(page.locator(".page-heading")).toContainText("$240 total limit");
});

test("the lab recalculates scores, skill check, budget and feedback before opening a sample plan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, "how-it-works");
  const proof = page.locator(".match-example");
  await expect(proof).toContainText("Ellie Parker");
  await proof.getByRole("button", { name: "Speaking 5.0" }).click();
  await expect(proof).toContainText("Daniel Brooks");
  await page.getByRole("link", { name: "Explore the match lab" }).click();
  const after = page.locator(".lab-result.changed");
  await expect(after).toContainText("Daniel Brooks");
  await pageButton(page, "Reading 5.0").click();
  await expect(after).toContainText("Anika Mehta");
  await expect(after.locator(".reading")).toContainText("6 lessons");
  await audit(page);
  await checkLayout(page);
  await pageButton(page, /Skill check/).click();
  await expect(after).toContainText("Daniel Brooks");
  await pageButton(page, "Essay development").click();
  await expect(after).toContainText("Ellie Parker");
  await expect(after.locator(".writing")).toContainText("9 lessons");
  await pageButton(page, /Course budget/).click();
  await expect(after).toContainText("Zoe Dlamini");
  await pageButton(page, "$210").click();
  await expect(after).toContainText("No course fits");
  await pageButton(page, /Lesson feedback/).click();
  await expect(after).toContainText("Daniel Brooks");
  await pageButton(page, "4 students").click();
  await expect(after).toContainText("Ellie Parker");
  await expect(page.locator(".lab-find")).toContainText("no effect");
  await pageButton(page, "25 students").click();
  await expect(page.locator(".lab-find")).toContainText("+3 fit points");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, /Section scores/).click();
  await pageButton(page, "Reading 5.0").click();
  await pageButton(page, "Explore this plan").click();
  await expect(page.locator(".top-match h3")).toHaveText("Anika Mehta");
  await expect(page.locator(".try-focus")).toContainText("Reading with Sophia");
  expect(await page.evaluate(() => localStorage.getItem("bw.plan"))).toBeNull();
});

test("a skill-specific introductory lesson has its own price, explanation and teacher brief", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 735 });
  await openExample(page);
  await pageButton(page, /Start with one skill/).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("One focused lesson");
  await pageButton(page, "Reading").click();
  await dialog.getByLabel("Practice topic").selectOption("headings");
  await expect(dialog.locator(".focus-tutor")).toContainText("Sophia Chen");
  await dialog.getByText("Profile and fit points").click();
  await checkLayout(page);
  await audit(page);
  await pageButton(page, /Try one lesson/).click();
  await expect(dialog).toContainText("Reading focus lesson");
  await expect(dialog.locator(".booking-kind")).toHaveCount(0);
  await pageButton(page, "Review booking").click();
  await expect(dialog).toContainText("$28 USD");
  await pageButton(page, "Confirm demo").click();
  await pageButton(page, "See the teacher side").click();
  await expect(page.locator(".reservation")).toContainText("Reading focus lesson");
  await page.getByText("View learning brief").click();
  await expect(page.locator(".brief-allocation")).toContainText("Reading");
  await expect(page.locator(".learning-brief")).toContainText(/heading/i);
  await checkLayout(page);
});

test("a learner picks the author of a single lesson across languages without reranking the plan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await openExample(page);
  await pageButton(page, /Start with one skill/).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Practice topic").selectOption("argument");
  await pageButton(page, "Compare lesson feedback").click();
  await expect(dialog.locator(".lesson-authors")).toHaveCount(0);
  await dialog.getByRole("button", { name: "I prefer B" }).click();
  const names = await dialog.locator(".lesson-authors b").allTextContents();
  expect(names).toHaveLength(2);
  const teacher = examples.find((t) => names[1].endsWith(t.name))!;
  const option = dialog.locator(".lesson-authors > div").nth(1);
  await expect(option).toHaveAttribute("data-selected", "true");
  await expect(option).toContainText("$" + teacher.rate);
  await expect(dialog.getByText("Apply to my matches")).toHaveCount(0);
  await checkLayout(page);
  await audit(page);
  await dialog.locator(".language-switch").click();
  await expect(option).toHaveAttribute("data-selected", "true");
  await expect(option).toContainText(teacher.name);
  await expect(dialog.locator(".teacher-reply p").first()).toHaveAttribute("lang", "zh-Hans");
  await checkLayout(page);
  await option.getByRole("button").click();
  await expect(dialog.locator(".focus-tutor h3")).toHaveText(teacher.name);
  await expect(dialog.getByLabel("练习主题")).toHaveValue("argument");
  await dialog.locator(".language-switch").click();
  await pageButton(page, "Compare lesson feedback").click();
  await dialog.getByRole("button", { name: "Another pair" }).click();
  await dialog.getByRole("button", { name: "Reveal both without choosing" }).click();
  await expect(dialog.locator(".lesson-authors b")).not.toHaveText(names);
  await page.keyboard.press("Escape");
  await expect(pageButton(page, "Compare lesson feedback")).toBeFocused();
  await expect(dialog.locator(".focus-tutor h3")).toHaveText(teacher.name);
  await pageButton(page, /Try one lesson/).click();
  await expect(dialog.locator(".booking-person")).toContainText(teacher.name);
  await expect(dialog).toContainText("Writing focus lesson");
  await pageButton(page, "Review booking").click();
  await expect(dialog).toContainText("$" + teacher.rate + " USD");
  await page.keyboard.press("Escape");
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  expect(await page.evaluate(() => localStorage.getItem("bw.plan"))).toBeNull();
});

test("private learner can opt in, edit and remove a past lesson response", async ({ page, request }) => {
  await page.setExtraHTTPHeaders(session("past-student"));
  await load(page, "plan");
  await pageButton(page, "Give lesson feedback").click();
  await expect(pageButton(page, "Save feedback")).toBeDisabled();
  await pageButton(page, "Yes").click();
  await page.getByRole("checkbox").check();
  await audit(page);
  await pageButton(page, "Save feedback").click();
  await expect(page.locator(".lesson-feedback")).toContainText("Your feedback · Yes");
  await page.locator("header .language-switch").click();
  await expect(page.locator(".lesson-feedback")).toContainText("你的反馈 · 很清楚");
  await page.locator("header .language-switch").click();
  await page.reload();
  await pageButton(page, "Edit feedback").click();
  await pageButton(page, "Partly").click();
  await page.getByRole("checkbox").check();
  await pageButton(page, "Save feedback").click();
  await expect(page.locator(".lesson-feedback")).toContainText("Your feedback · Partly");
  const owner = await (await request.get("/api/account", { headers: session("past-coach") })).json();
  expect(owner.account.teaching[0].response).toBeUndefined();
  await pageButton(page, "Remove feedback").click();
  await pageButton(page, "Confirm removal of feedback").click();
  await expect(pageButton(page, "Give lesson feedback")).toBeVisible();
});

test("student can enter a real section profile and refine the quiz with four adaptive answers", async ({
  page,
}) => {
  await load(page, "quiz");
  await pageButton(page, /IELTS Academic/).click();
  await pageButton(page, "Continue").click();
  await page.getByText("Add section scores & minimums").click();
  await page.getByLabel("Minimum in every section").selectOption("6.5");
  for (const [s, n] of Object.entries({
    Speaking: "6",
    Writing: "5",
    Reading: "6.5",
    Listening: "6.5",
  })) {
    await page.getByLabel(s + " last score").selectOption(n);
  }
  await expect(page.getByLabel("Current band")).toHaveValue("6");
  await pageButton(page, "Continue").click();
  await pageButton(page, /Writing/).click();
  await pageButton(page, /Speaking/).click();
  await page.getByText("What’s getting in your way?").click();
  await pageButton(page, "Developing my argument").click();
  await pageButton(page, /Take the longer four-question check/).click();
  for (let i = 0; i < 4; i++) {
    await page.locator("dialog .practice-options button").first().click();
    await pageButton(page, i < 3 ? "Next question" : "Review results").click();
  }
  await pageButton(page, "Use these results").click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Written corrections").click();
  await pageButton(page, "Continue").click();
  await page.getByText("Set exact price limits").click();
  await page.getByLabel("Whole course").fill("360");
  await pageButton(page, "See my matches").click();
  await expect(page.locator(".signals-applied")).toBeVisible();
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!));
  expect(plan.minimum).toBe(6.5);
  expect(plan.sections.Writing).toBe(5);
  expect(plan.evidence).toHaveLength(4);
  expect(plan.methods).toContain("marking");
  expect(plan.courseBudget).toBe(360);
  expect(plan.topics).toEqual(["argument"]);
  await page.reload();
  await expect(page.locator(".signals-applied")).toBeVisible();
});

test("a two-lesson sprint explains time left uncovered by the deadline", async ({ page }) => {
  await page.addInitScript((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), {
    ...exampleGoals,
    sections: { Writing: 5, Speaking: 5, Reading: 5, Listening: 5 },
    minimum: 6.5,
    deadline: 2,
    pace: 1,
  });
  await load(page, "plan");
  await expect(page.locator(".time-alert").first()).toContainText("No lesson time");
  await expect(page.locator(".independent")).toContainText("Reading");
  await expect(page.locator(".independent")).toContainText("Listening");
  await expect(page.locator(".week .unit")).toHaveCount(2);
});

test("a short phone can resume the quiz, change study time and preview realistic prices", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page, "quiz");
  await pageButton(page, /IELTS Academic/).click();
  const advance = async () => {
    await expect(pageButton(page, "Continue")).toBeInViewport({ ratio: 1 });
    await pageButton(page, "Continue").click();
  };
  await advance();
  await page.getByLabel("Current band").selectOption("6");
  await page.getByText("Add section scores & minimums").click();
  await page.getByLabel("Writing minimum").selectOption("7");
  await page.getByLabel("Minimum in every section").selectOption("6.5");
  await expect(page.getByLabel("Writing minimum")).toHaveValue("7");
  await advance();
  await pageButton(page, /Writing/).click();
  await pageButton(page, /Speaking/).click();
  await expect(pageButton(page, /Writing/)).toHaveAccessibleName(/Priority 1/);
  await expect(pageButton(page, /Speaking/)).toHaveAccessibleName(/Priority 2/);
  await advance();
  await pageButton(page, "Skip practice").click();
  await pageButton(page, "8 weeks").click();
  await page.getByText("Set my independent study time").click();
  await pageButton(page, "15 min").click();
  await pageButton(page, "45 min").click();
  await expect(pageButton(page, "45 min")).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByText("Quiz resumed")).toBeVisible();
  await expect(pageButton(page, "45 min")).toHaveAttribute("aria-pressed", "true");
  await pageButton(page, /Step 3 of 5/).click();
  await expect(pageButton(page, /Writing/)).toHaveAttribute("aria-pressed", "true");
  await pageButton(page, /Step 4 of 5/).click();
  await pageButton(page, "Save & exit").click();
  await page.getByRole("link", { name: "Resume quiz" }).first().click();
  await advance();
  await expect(pageButton(page, "See my matches")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".quiz-outlook")).toContainText("sample course");
  await page.getByText("Set exact price limits").click();
  await page.getByLabel("Whole course").fill("80");
  await expect(page.locator(".quiz-outlook")).toContainText(/Writing lesson from \$/);
  await page.getByLabel("Whole course").fill("10");
  await expect(page.locator(".quiz-outlook")).toContainText("No matches yet");
  await page.getByLabel("Whole course").fill("");
  await pageButton(page, "Mon").click();
  await expect(page.locator(".quiz-outlook")).toContainText("Single lessons only");
  await pageButton(page, "Switch to one lesson a week").click();
  await expect(page.locator(".quiz-outlook")).toContainText("sample sprint");
  await expect(page.locator(".quiz-outlook")).toContainText("$160 for 8 lessons");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "See my matches").click();
  await expect(page.locator(".plan-metrics")).toContainText("45 min");
  expect(await page.evaluate(() => sessionStorage.getItem("bw.quiz"))).toBeNull();
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!));
  expect(plan).toMatchObject({
    minutes: 45,
    pace: 1,
    studyDays: [1],
    minimums: { Writing: 7 },
    focus: ["Writing", "Speaking"],
  });
});

test("a draft can be discarded, stays separate from the tour and cannot corrupt a completed plan", async ({
  page,
}) => {
  await load(page, "quiz");
  await pageButton(page, /IELTS General Training/).click();
  await pageButton(page, "Continue").click();
  await page.getByLabel("Target band").selectOption("8");
  await pageButton(page, "Save & exit").click();
  const draft = await page.evaluate(() => sessionStorage.getItem("bw.quiz"));
  await load(page, "demo");
  await pageButton(page, "Walk through the quiz").click();
  await pageButton(page, "Continue").click();
  await expect(page.getByLabel("Target band")).toHaveValue("7");
  expect(await page.evaluate(() => sessionStorage.getItem("bw.quiz"))).toEqual(draft);
  await load(page, "quiz");
  await expect(page.getByLabel("Target band")).toHaveValue("8");
  await pageButton(page, "Start over").click();
  await expect(pageButton(page, "Continue")).toBeDisabled();
  expect(await page.evaluate(() => sessionStorage.getItem("bw.quiz"))).toBeNull();
  await page.evaluate(
    (value) => sessionStorage.setItem("bw.quiz", JSON.stringify({ ...JSON.parse(value!), step: -1 })),
    draft,
  );
  await page.reload();
  await expect(pageButton(page, "Continue")).toBeDisabled();
  await page.evaluate(
    ({ value, goals }) => {
      sessionStorage.setItem("bw.quiz", value!);
      localStorage.setItem("bw.plan", JSON.stringify(goals));
    },
    { value: draft, goals: exampleGoals },
  );
  await page.reload();
  await pageButton(page, /Step 2 of 5/).click();
  await expect(page.getByLabel("Target band")).toHaveValue("7");
  await page.getByLabel("Target band").selectOption("8.5");
  await page.reload();
  await expect(page.getByLabel("Target band")).toHaveValue("8.5");
  await pageButton(page, "Discard edits").click();
  await pageButton(page, /Step 2 of 5/).click();
  await expect(page.getByLabel("Target band")).toHaveValue("7");
  expect(await page.evaluate(() => sessionStorage.getItem("bw.quiz"))).toBeNull();
});

test("compare a saved pair, check an exclusion and consciously book a separate lesson", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await load(page, "teachers");
  await pageButton(page, "Compare teachers").click();
  await expect(page.locator(".pair-conclusion")).toContainText("per lesson");
  await expect(page.locator(".pair")).not.toContainText("/100");
  await pageButton(page, "Close comparison").click();
  for (const name of ["Daniel Brooks", "Ellie Parker", "Anika Mehta"])
    await pageButton(page, "Save " + name).click();
  await page.evaluate((plan) => localStorage.setItem("bw.plan", JSON.stringify(plan)), {
    ...exampleGoals,
    budget: 25,
  });
  await load(page, "saved");
  await pageButton(page, "Compare saved").click();
  const panel = page.locator(".pair");
  await expect(panel).toContainText("Full course");
  await expect(panel).toContainText("$300 for 12 lessons");
  await panel.getByLabel("Second teacher").selectOption("ellie");
  await expect(panel).toContainText("$32 per lesson is above your $25 limit.");
  await expect(panel.getByLabel("First teacher").locator('option[value="ellie"]')).toBeDisabled();
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "View profile for Ellie Parker").click();
  await expect(page.getByRole("dialog")).toContainText("Outside your plan");
  await expect(pageButton(page, "Try booking")).toHaveCount(0);
  await pageButton(page, "View other times").click();
  await pageButton(page, "Book separately").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Separate lesson");
  await expect(pageButton(page, /Full course/)).toHaveCount(0);
  await checkLayout(page);
  await pageButton(page, /Use suggested time/).click();
  await expect(pageButton(page, "Review booking")).toBeEnabled();
  const original = await dialog.locator(".booking-suggest small").innerText();
  await dialog.locator(".timezone button").click();
  await dialog.getByLabel("Time zone").selectOption("Asia/Kolkata");
  await expect(pageButton(page, "Review booking")).toBeEnabled();
  await expect(dialog.locator(".booking-suggest small")).not.toHaveText(original);
  const time = await dialog.locator(".booking-suggest small").innerText();
  await pageButton(page, "Review booking").click();
  await expect(dialog).toContainText(time);
  await expect(dialog).toContainText("$32 USD");
  await expect(dialog).toContainText("Separate lesson");
  await page.keyboard.press("Escape");
  await expect(panel).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!).budget)).toBe(25);
});

test("a course above the total limit can still lead to a correctly priced focused lesson", async ({
  page,
}) => {
  await load(page, "home");
  await page.evaluate((plan) => localStorage.setItem("bw.plan", JSON.stringify(plan)), {
    ...exampleGoals,
    courseBudget: 80,
  });
  await load(page, "teachers");
  await pageButton(page, "Ellie Parker").click();
  await expect(page.getByRole("dialog")).toContainText("above your $80 course limit");
  await expect(page.getByRole("dialog")).toContainText("one Writing lesson");
  await pageButton(page, "Try booking").click();
  await expect(page.getByRole("dialog")).toContainText("Writing focus lesson");
  await pageButton(page, /Use suggested time/).click();
  await pageButton(page, "Review booking").click();
  await expect(page.getByRole("dialog")).toContainText("$32 USD");
  await expect(page.getByRole("dialog")).toContainText("1 × 50-minute lesson");
});

test("teachers can reorder skills without losing their specialties and preview a match privately", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") writes.push(r.url());
  });
  await load(page, "teacher-demo");
  await pageButton(page, "Preview application").click();
  await expect(page.locator(".upload-row .portrait img")).toBeVisible();
  await pageButton(page, "Continue").click();
  const order = page.getByRole("list", { name: "Teaching priority" });
  await expect(order.locator("li").first()).toContainText("Writing");
  await pageButton(page, "Move Speaking up").click();
  await expect(order.locator("li").first()).toContainText("Speaking");
  await page.locator(".teaching-extras>summary").click();
  await expect(pageButton(page, "Essay development")).toHaveAttribute("aria-pressed", "true");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Continue").click();
  await expect(page.locator(".listing-review")).toContainText("30 weekly starts across 5 days");
  await pageButton(page, "Test a match").click();
  const fit = page.locator(".test-result");
  await expect(fit).toContainText("Full course");
  const writing = await fit.innerText();
  await page.getByLabel("Student example").selectOption("1");
  await expect(fit).not.toHaveText(writing);
  await page.locator(".sample-fit .timezone button").click();
  await page.getByRole("combobox", { name: "Student time zone" }).selectOption("Asia/Kolkata");
  await expect(fit).toContainText("Full course");
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Preview profile").click();
  await expect(page.locator("dialog .tags span").first()).toHaveText("Speaking");
  await expect(page.getByRole("dialog")).toContainText("Ellie Parker");
  await expect(page.getByRole("dialog")).toContainText("$32");
  await expect(page.getByRole("dialog").locator(".favorite")).toHaveCount(0);
  await pageButton(page, "Back to application").click();
  await pageButton(page, "Back").click();
  await page.getByLabel("Price per 50-minute lesson").fill("55");
  await pageButton(page, "Continue").click();
  await pageButton(page, "Test a match").click();
  await expect(fit).toContainText("$55 per lesson is above your $35 limit");
  expect(writes).toEqual([]);
  expect(
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("bw."))),
  ).toEqual([]);
});

test("a presenter can switch views, test scheduling and feedback, and reset without changing the student's plan", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page);
  await page.evaluate((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), exampleGoals);
  await load(page, "lab");
  const nav = page.getByRole("navigation", { name: "Demo views" });
  await pageButton(page, /Weekly schedule/).click();
  const changed = page.locator(".lab-result.changed");
  await expect(changed).toContainText("Single lesson only");
  await expect(changed).toContainText("1 lesson · 50 min");
  await expect(changed).not.toContainText("$384");
  await pageButton(page, "Explore this plan").click();
  await expect(page.locator(".top-match")).toContainText("Single lesson only");
  await nav.getByText("Match lab").click();
  await expect(pageButton(page, /Weekly schedule/)).toHaveAttribute("aria-pressed", "true");
  await pageButton(page, "Mon + Wed").click();
  await expect(changed).toContainText("12 lessons");
  await pageButton(page, /Teaching style/).click();
  await expect(changed).toContainText("Daniel Brooks");
  await pageButton(page, "Written corrections").click();
  await expect(changed).toContainText("Ellie Parker");
  await pageButton(page, /Lesson feedback/).click();
  await pageButton(page, "25 students").click();
  await expect(changed).toContainText("Daniel Brooks");
  await pageButton(page, "Explore this plan").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await expect(page.locator(".tour-hint")).toHaveText("Simulated feedback");
  await nav.getByText("Teacher").click();
  await expect(page.locator(".teacher-demo-head")).toContainText("Daniel");
  await nav.getByText("Student").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await nav.getByText("Match lab").click();
  await expect(pageButton(page, "25 students")).toHaveAttribute("aria-pressed", "true");
  await pageButton(page, "Reset demo").click();
  await expect(pageButton(page, "Speaking 5.0")).toHaveAttribute("aria-pressed", "true");
  await nav.getByText("Student").click();
  await pageButton(page, "See Maya’s matches").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  await pageButton(page, "Exit demo").click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!))).toEqual(exampleGoals);
});

test("return to unfinished practice, rerun a checkpoint, undo and remove the personal data", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page);
  await page.evaluate((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), demoGoals);
  await load(page, "plan");
  const marks = page.locator(".week .mark-task input");
  await marks.nth(0).check();
  await marks.nth(1).check();
  await expect(page.locator(".practice-tracker")).toContainText("2 of 12 activities practiced");
  await page.reload();
  await pageButton(page, /Continue week 2/).click();
  await expect(page.locator("#practice-3")).toBeFocused();
  await expect(page.locator("#practice-3")).toBeInViewport();
  await expect(marks.first()).toBeChecked();
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Update scores after practice").click();
  await page.getByLabel("Writing last score").selectOption("6");
  await expect(page.locator(".score-checkpoint")).toContainText("Writing 5.0 → 6.0");
  await expect(page.locator(".score-checkpoint")).toContainText("Ellie Parker → Daniel Brooks");
  await expect(page.locator(".score-checkpoint")).toContainText("$384 → $200 total");
  await checkLayout(page);
  await pageButton(page, "Apply changes").click();
  await expect(page.locator(".undo-plan")).toContainText("12 → 8 lessons");
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await pageButton(page, "Undo change").click();
  await expect(page.locator(".top-match")).toContainText("Ellie Parker");
  await expect(page.locator(".practice-tracker")).toContainText("2 of 12");
  await pageButton(page, "Lower cost").first().click();
  await expect(page.locator(".top-match")).toContainText("Daniel Brooks");
  await expect(page.locator(".practice-tracker")).toContainText("2 of 12");
  await pageButton(page, "Reset practice").click();
  await pageButton(page, "Keep marks").click();
  await expect(page.locator(".practice-tracker")).toContainText("2 of 12");
  await pageButton(page, "Reset practice").click();
  await pageButton(page, "Clear practice").click();
  await expect(page.locator(".practice-tracker")).toContainText("0 of 12");
  await pageButton(page, "Go to lesson 1").click();
  await marks.first().check();
  await pageButton(page, "Remove plan").click();
  await checkLayout(page);
  await pageButton(page, "Confirm removal").click();
  await expect(page.locator(".practice-tracker")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bw.practice") || "[]"))).toEqual([]);
});

test("demo practice stays in the tour and resets independently of a learner's work", async ({
  page,
}) => {
  await load(page, "demo");
  await pageButton(page, "See Maya’s matches").click();
  await page.locator(".week .mark-task input").first().check();
  const tour = page.getByRole("navigation", { name: "Demo views" });
  await tour.getByText("Match lab").click();
  await tour.getByText("Student").click();
  await expect(page.locator(".practice-tracker")).toContainText("1 of 12");
  expect(await page.evaluate(() => localStorage.getItem("bw.practice"))).toBeNull();
  await pageButton(page, "Reset demo").click();
  await pageButton(page, "See Maya’s matches").click();
  await expect(page.locator(".practice-tracker")).toContainText("0 of 12");
});

test("a close call offers one optional question, a price preview and a reversible choice", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 620 });
  await openExample(page);
  await pageButton(page, "Help me choose").click();
  await expect(pageButton(page, "Use my answer")).toBeDisabled();
  await pageButton(page, /Written corrections/).click();
  await expect(page.locator(".decision-result")).toContainText("Ellie stays first");
  await pageButton(page, /Mock interviews/).click();
  await expect(page.locator(".decision-result")).toContainText("Daniel moves into first place");
  await expect(page.locator(".decision-result")).toContainText("$84 less");
  await expect(page.locator(".decision-pair")).toBeInViewport();
  expect(
    await page.locator(".decision-pair>div").evaluateAll((cards) =>
      cards.every((card) => {
        const name = card.querySelector("strong")!.getBoundingClientRect();
        const score = card.querySelector(":scope > span")!.getBoundingClientRect();
        return score.top >= name.bottom;
      }),
    ),
  ).toBe(true);
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Keep my match").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  await pageButton(page, "Help me choose").click();
  await pageButton(page, /Mock interviews/).click();
  await pageButton(page, "Use my answer").click();
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
  await expect(page.locator(".top-match")).toContainText("$300");
  await expect(pageButton(page, "Help me choose")).toHaveCount(0);
  await pageButton(page, "Why this match?").click();
  await page.getByRole("dialog").locator("summary").filter({ hasText: "Teaching approach" }).click();
  await expect(page.getByRole("dialog")).toContainText("mock interviews twice");
  await page.keyboard.press("Escape");
  await pageButton(page, "Undo change").click();
  await expect(page.locator(".top-match h3")).toHaveText("Ellie Parker");
  expect(await page.evaluate(() => localStorage.getItem("bw.plan"))).toBeNull();
});

test("a learner without a known band starts with one clearly priced level check", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page, "quiz");
  await pageButton(page, /still deciding/).click();
  for (let i = 0; i < 3; i++) await pageButton(page, "Continue").click();
  await pageButton(page, "Skip practice").click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Up to $25").click();
  await pageButton(page, "See my matches").click();
  await expect(page.locator(".top-match .quote")).toBeInViewport();
  const rate = await page.locator(".top-match .quote strong").first().innerText();
  await pageButton(page, /Check my level with/).click();
  await expect(pageButton(page, /Single lesson/)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".booking-bottom")).toContainText(rate + " USD");
  await pageButton(page, /Use suggested time/).click();
  await pageButton(page, "Review booking").click();
  await expect(page.locator(".booking-review")).toContainText("IELTS level check");
  await expect(page.locator(".booking-review")).toContainText("1 × 50-minute lesson");
});

test("a demo booking follows the student and teacher across tabs and resets without a live action", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (req) => {
    if (req.method() !== "GET") writes.push(req.url());
  });
  await page.setViewportSize({ width: 320, height: 690 });
  await openExample(page);
  await pageButton(page, "Try booking with Ellie").click();
  await pageButton(page, /Single lesson/).click();
  await pageButton(page, "Review booking").click();
  await pageButton(page, "Confirm demo").click();
  const when = await page.locator(".confirmation p").first().innerText();
  await page.keyboard.press("Escape");
  const booking = page.getByRole("region", { name: "Maya’s demo booking" });
  await expect(booking).toContainText("$32 USD");
  await expect(booking).toContainText(when);
  await expect(booking).toContainText("Awaiting teacher");
  await booking.getByRole("link", { name: "View as teacher" }).click();
  await pageButton(page, "Accept request").click();
  await pageButton(page, "Confirm lesson").click();
  await page.getByRole("link", { name: "Student", exact: true }).click();
  await expect(booking.locator(".status-accepted")).toHaveText("Accepted");
  await expect(booking).toContainText(when);
  await expect(booking.getByRole("button", { name: /Pay/ })).toHaveCount(0);
  await checkLayout(page);
  await audit(page);
  await page.getByRole("link", { name: "Match lab", exact: true }).click();
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await expect(page.locator(".status-accepted")).toHaveText("Accepted");
  await page.getByRole("link", { name: "See student update" }).click();
  await pageButton(page, "Cancel lesson").click();
  await pageButton(page, "Confirm cancellation").click();
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await expect(page.locator(".status-cancelled")).toHaveText("Cancelled");
  await pageButton(page, "Reset request").click();
  await page.getByRole("link", { name: "Student", exact: true }).click();
  await expect(booking).toContainText("Awaiting teacher");
  await pageButton(page, "Reset demo").click();
  await pageButton(page, "See Maya’s matches").click();
  await expect(booking).toHaveCount(0);
  expect(writes).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("bw.plan"))).toBeNull();
});

test("a mobile learner sees the same affordable lesson from quiz through booking and keeps their cap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page, "quiz");
  await pageButton(page, /IELTS Academic/).click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Continue").click();
  await pageButton(page, /Writing/).click();
  await pageButton(page, "Continue").click();
  await pageButton(page, "Skip practice").click();
  await pageButton(page, "Continue").click();
  await page.getByText("Set exact price limits").click();
  await page.getByLabel("Whole course").fill("90");
  await expect(page.locator(".quiz-outlook")).toContainText("Writing lesson from $20");
  await pageButton(page, "See my matches").click();
  const offer = page.locator(".no-match .low-price");
  await expect(offer).toBeInViewport({ ratio: 1 });
  await expect(offer).toContainText("One Writing lesson · $20");
  await expect(page.locator(".no-match")).toContainText("$70 above your $90 limit");
  await checkLayout(page);
  await audit(page);
  await offer.click();
  await expect(page.locator(".focus-tutor")).toContainText("Zoe Dlamini");
  await pageButton(page, /See times · \$20/).click();
  await expect(page.locator("dialog")).toContainText("Writing focus lesson");
  await expect(page.locator("dialog .booking-kind")).toHaveCount(0);
  await pageButton(page, /Use suggested time/).click();
  await pageButton(page, "Review booking").click();
  await expect(page.locator(".booking-bottom")).toContainText("$20 USD");
  await page.keyboard.press("Escape");
  await pageButton(page, "Compare changes").click();
  await expect(page.locator(".recover")).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!).courseBudget)).toBe(90);
});

test("directory filters distinguish eligible courses and focused lessons with a tight budget", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript((plan) => {
    if (!localStorage.getItem("bw.plan")) localStorage.setItem("bw.plan", JSON.stringify(plan));
  }, demoGoals);
  await load(page, "teachers");
  const select = page.getByLabel("Filter by plan fit");
  await select.selectOption("course");
  await expect(page.locator(".teacher-card")).toHaveCount(4);
  await expect(page.locator(".directory-fit").first()).toContainText("Full course");
  await checkLayout(page);
  await page.evaluate(() =>
    localStorage.setItem(
      "bw.plan",
      JSON.stringify({ ...JSON.parse(localStorage.getItem("bw.plan")!), courseBudget: 90 }),
    ),
  );
  await load(page, "teachers");
  await select.selectOption("single");
  await page.getByLabel("Sort teachers").selectOption("price");
  const first = page.locator(".teacher-card").first();
  await expect(first).toContainText("Writing lesson only · $20");
  await expect(first).toContainText("Zoe Dlamini");
  await expect(page.locator(".directory-fit.outside")).toHaveCount(0);
  await checkLayout(page);
  await audit(page);
  await pageButton(page, "Zoe Dlamini").click();
  await expect(page.locator("dialog")).toContainText("one Writing lesson");
  await page.keyboard.press("Escape");
  await select.selectOption("course");
  await expect(page.locator(".teacher-card")).toHaveCount(0);
  await pageButton(page, "Clear filters").first().click();
  await expect(page.locator(".teacher-card")).toHaveCount(8);
});

test.describe.serial("Teacher marketplace", () => {
  test("applications require sign-in and stay private until approved", async ({ page, request }) => {
    expect((await request.get("/api/applications")).status()).toBe(401);
    expect((await request.post("/api/applications", { data: {} })).status()).toBe(401);
    await page.setExtraHTTPHeaders(session("teacher"));
    await load(page, "teach");
    await pageButton(page, "Apply to teach").click();
    await page.getByLabel("Public name").fill("Morgan Lee");
    await page.getByLabel("Country").fill("Canada");
    await page.locator(".custom-bio>summary").click();
    await page
      .getByLabel("Introduce yourself")
      .fill(
        "Learn how to plan a strong response to any IELTS question with detailed feedback and timed practice.",
      );
    const chineseBio =
      "从审题到修改，我会和你一起分析写作难点，结合限时训练，帮助你准确表达自己的观点。";
    await page.getByText("Chinese introduction (optional)").click();
    await page.getByLabel("Introduction for Chinese readers").fill(chineseBio);
    await page.locator("header .language-switch").click();
    await expect(page.locator(".teach-preview")).toContainText(chineseBio);
    await expect(page.getByLabel("公开显示的姓名")).toHaveValue("Morgan Lee");
    await page.getByLabel("使用的语言").fill("英语、普通话");
    await page.locator("header .language-switch").click();
    await expect(page.locator(".teach-preview")).toContainText("Learn how to plan a strong response");
    await page.getByLabel("Profile photo").setInputFiles("public/images/teachers-a.webp");
    await expect(pageButton(page, "Remove")).toBeVisible();
    await pageButton(page, "Continue").click();
    await page.getByLabel("Qualification").fill("CELTA");
    await page.getByLabel("Years teaching").fill("4");
    await page.getByLabel(/Price per 50-minute/).fill("30");
    await pageButton(page, "Academic").click();
    await pageButton(page, "Writing").click();
    await pageButton(page, "Speaking").click();
    await page.locator(".teaching-extras>summary").click();
    await pageButton(page, "Essay development").click();
    await pageButton(page, "Written corrections").click();
    await pageButton(page, "5.5 – 6.5").click();
    await pageButton(page, "Continue").click();
    await pageButton(page, "Mon").click();
    await pageButton(page, "Wed").click();
    await pageButton(page, "Fri").click();
    await pageButton(page, "4 pm").click();
    await pageButton(page, "7 pm").click();
    await page.getByRole("checkbox").check();
    await pageButton(page, "Submit application").click();
    await expect(page.getByText("Under review")).toBeVisible();
    const result = await (await request.get("/api/account", { headers: session("teacher") })).json();
    const application = result.account.application;
    expect(application.status).toBe("pending");
    expect(application.profile.bioZh).toBe(chineseBio);
    expect((await request.get(application.photo)).status()).toBe(404);
    expect((await request.get("/api/applications", { headers: session("teacher") })).status()).toBe(403);
    expect(await (await request.get("/api/catalog")).json()).toEqual({ teachers: [], busy: {} });
    await page.setExtraHTTPHeaders(session("reviewer"));
    await load(page, "review");
    await expect(page.getByText("Morgan Lee")).toBeVisible();
    await expect(page.locator(".profile-translations")).toContainText(chineseBio);
    await page.locator("header .language-switch").click();
    await expect(page.locator(".profile-translations")).toContainText(
      "Learn how to plan a strong response",
    );
    await expect(page.getByText("教师入驻申请", { exact: true })).toBeVisible();
    await page.locator("header .language-switch").click();
    await pageButton(page, "Approve & list").click();
    await pageButton(page, "Confirm approve & list").click();
    await expect(page.getByText("All caught up")).toBeVisible();
    const catalog = await (await request.get("/api/catalog")).json();
    expect(catalog.teachers).toHaveLength(1);
    expect(catalog.teachers[0].email).toBeUndefined();
    expect(catalog.teachers[0].expertise).toEqual(["argument"]);
    expect(catalog.teachers[0].levels).toEqual(["development"]);
    expect(catalog.teachers[0].methods).toEqual(["marking"]);
    expect(catalog.teachers[0].owner).toBeUndefined();
    expect(catalog.teachers[0].bioZh).toBe(chineseBio);
    const image = await request.get(application.photo);
    expect(image.headers()["content-type"]).toBe("image/jpeg");
    expect(Array.from((await image.body()).subarray(0, 3))).toEqual([255, 216, 255]);
    await load(page, "teachers");
    await expect
      .poll(() =>
        page
          .locator(".headshot")
          .first()
          .evaluate((el: HTMLImageElement) => el.naturalWidth),
      )
      .toBe(480);
    await page.getByLabel("Filter by spoken language").selectOption("Mandarin");
    await expect(page.locator(".spoken-list")).toContainText("English, Mandarin");
    await pageButton(page, "Morgan Lee").click();
    await page.locator("dialog .language-switch").click();
    await expect(page.getByRole("dialog")).toContainText(chineseBio);
    await expect(page.getByRole("dialog")).toContainText("英语、中文（普通话）");
  });

  test("a guest returns from sign-in to their chosen course, time zone and language without submitting a request", async ({
    page,
    request,
  }) => {
    await page.addInitScript((goals) => {
      if (location.protocol === "http:") localStorage.setItem("bw.plan", JSON.stringify(goals));
    }, exampleGoals);
    await mockPlanSignIn(page, "zh");
    await load(page, "plan");
    await pageButton(page, "Choose a time with Morgan").click();
    await pageButton(page, /Full course/).click();
    await page.locator(".time-options button").first().click();
    await page.locator("dialog .timezone button").click();
    await page.locator("dialog .timezone select").selectOption("Asia/Shanghai");
    await pageButton(page, "Review booking").click();
    await page.locator("dialog .language-switch").click();
    const selected = await page.locator("dialog .booking-review").innerText();
    await page.setExtraHTTPHeaders(session("returning-student"));
    await page.getByRole("dialog").getByRole("link", { name: "登录", exact: true }).click();
    await expect(page.getByLabel("你的姓名")).toBeVisible();
    await expect(page.locator("dialog .booking-review")).toHaveText(selected, { useInnerText: true });
    await expect(page.locator("dialog .booking-review")).toContainText("GMT+8");
    await expect(page.locator("dialog .consent input")).not.toBeChecked();
    expect(await page.evaluate(() => sessionStorage.getItem("bw.booking"))).toBeNull();
    expect(
      (await (await request.get("/api/account", { headers: session("returning-student") })).json())
        .account.bookings,
    ).toHaveLength(0);
    await page.locator("dialog .language-switch").click();
    await pageButton(page, "Back").click();
    await page.locator("dialog .timezone button").click();
    await expect(page.locator("dialog .timezone select")).toHaveValue("Asia/Shanghai");
  });

  test("a changed later date reopens the updated timetable and keeps the learner's note for review", async ({
    page,
    request,
  }) => {
    const headers = session("teacher");
    const app = (await (await request.get("/api/account", { headers })).json()).account.application;
    const schedule = scheduleOf(app.profile);
    await page.setExtraHTTPHeaders(session("schedule-review"));
    await page.addInitScript((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), exampleGoals);
    await load(page, "plan");
    await page.locator(".plan-dates-link").click();
    await pageButton(page, "Use this start time").click();
    await pageButton(page, "Review booking").click();
    await page.locator("dialog .course-dates summary").click();
    const times = page.locator("dialog .course-dates time");
    const read = async () => {
      await expect(times).toHaveCount(12);
      return times.evaluateAll((rows) => rows.map((t) => Date.parse(t.getAttribute("datetime")!)));
    };
    const original = await read();
    await page.getByLabel("Your name").fill("Mia Sun");
    await page.locator(".lesson-note .text-link").click();
    await pageButton(page, "English draft").click();
    const note = await page.locator(".lesson-note textarea").inputValue();
    await page.locator("dialog .consent input").check();
    const dayOff = dateKey(wallClock(original[3], schedule.zone));
    const revision = await request.put("/api/availability", {
      headers,
      data: { id: app.id, version: app.submitted, schedule: { ...schedule, closedDates: [dayOff] } },
    });
    expect(revision.ok()).toBeTruthy();
    const { revision: version } = await revision.json();
    try {
      const result = page.waitForResponse(
        (r) => r.url().endsWith("/api/reservations") && r.request().method() === "POST",
      );
      await pageButton(page, "Send request").click();
      expect((await result).status()).toBe(409);
      await expect(pageButton(page, "Check new dates")).toBeVisible();
      await page.locator("dialog .language-switch").click();
      await expect(page.getByRole("alert")).toContainText("首课时间不变");
      await pageButton(page, "核对新课表").click();
      await expect(page.locator("dialog .course-dates summary")).toBeFocused();
      const updated = await read();
      expect(updated[0]).toBe(original[0]);
      expect(updated).not.toContain(original[3]);
      expect(updated.map((s) => dateKey(wallClock(s, schedule.zone)))).not.toContain(dayOff);
      await pageButton(page, "核对预约").click();
      await expect(page.locator(".lesson-note textarea")).toHaveValue(note);
      await expect(page.locator("dialog .consent input")).not.toBeChecked();
      await expect(pageButton(page, "发送预约请求")).toBeDisabled();
      expect(
        (await (await request.get("/api/account", { headers: session("schedule-review") })).json())
          .account.bookings,
      ).toHaveLength(0);
    } finally {
      expect(
        (
          await request.put("/api/availability", { headers, data: { id: app.id, version, schedule } })
        ).ok(),
      ).toBeTruthy();
    }
  });

  test("student requests a course, teacher accepts and student cancels", async ({ page, request }) => {
    await page.setExtraHTTPHeaders(session("student"));
    await page.addInitScript(
      (goals) => localStorage.setItem("bw.plan", JSON.stringify(goals)),
      exampleGoals,
    );
    await load(page, "plan");
    await pageButton(page, "Choose a time with Morgan").click();
    await pageButton(page, /Full course/).click();
    await page.locator(".time-options button").first().click();
    await page.locator("dialog .timezone button").click();
    await page.locator("dialog .timezone select").selectOption("Asia/Shanghai");
    const selectedTime = await page.locator("dialog .booking-suggest small").innerText();
    const proposals = async (scope: string) => {
      const schedule = page.locator(scope + " .course-dates");
      await schedule.locator("summary").click();
      await expect(schedule.locator("time")).toHaveCount(12);
      const instants = await schedule
        .locator("time")
        .evaluateAll((nodes) => nodes.map((el) => Date.parse(el.getAttribute("datetime")!)));
      await schedule.locator("summary").click();
      return instants;
    };
    const expected = await proposals("dialog");
    await pageButton(page, "Review booking").click();
    expect(await proposals("dialog")).toEqual(expected);
    await page.getByLabel("Your name").fill("林雨欣");
    await pageButton(page, /Note to your teacher/).click();
    await page.locator("dialog .lesson-note textarea").fill("希望练习如何用例子支持论点。");
    await expect(pageButton(page, "Send request")).toBeDisabled();
    await page
      .getByRole("dialog")
      .getByRole("checkbox", { name: /I agree to share my name/ })
      .check();
    await page.locator("dialog .language-switch").click();
    await expect(page.getByLabel("你的姓名")).toHaveValue("林雨欣");
    await expect(
      page.getByRole("dialog").getByRole("checkbox", { name: /我同意将我的姓名/ }),
    ).toBeChecked();
    await pageButton(page, "发送预约请求").click();
    await expect(page.getByText("老师已收到你的预约请求")).toBeVisible();
    await page.locator("dialog .language-switch").click();
    await expect(page.getByText("Your teacher has your request")).toBeVisible();
    await pageButton(page, "Go to my plan").click();
    await expect(page.locator(".reservation")).toContainText("12 lessons · $360 USD");
    await expect(page.locator(".reservation")).not.toContainText("teacher@example.test");
    await expect(page.locator(".lesson-metadata")).toContainText(selectedTime);
    await expect(page.locator(".local-counterpart")).toContainText("On this device");
    const rec = (await (await request.get("/api/account", { headers: session("student") })).json())
      .account.bookings[0];
    expect(rec.displayZone).toBe("Asia/Shanghai");
    expect(rec.proposedStarts).toEqual(expected);
    expect(await proposals(".reservation")).toEqual(expected);
    expect(
      (
        await request.patch("/api/reservations", {
          headers: session("outsider"),
          data: { id: rec.id, action: "accept" },
        })
      ).status(),
    ).toBe(404);
    expect(
      (
        await request.patch("/api/reservations", {
          headers: session("student"),
          data: { id: rec.id, action: "accept" },
        })
      ).status(),
    ).toBe(409);
    await page.setExtraHTTPHeaders(session("teacher"));
    await load(page, "teach");
    await expect(page.locator(".reservation")).not.toContainText("student@example.test");
    await expect(page.locator(".reservation")).toContainText("林雨欣");
    expect(await proposals(".reservation")).toEqual(expected);
    await expect(page.locator(".shared-lesson-note")).toContainText("希望练习如何用例子支持论点。");
    await expect(page.locator(".local-counterpart")).toContainText(selectedTime);
    await pageButton(page, "Edit availability").click();
    await page.getByLabel("Set hours for").selectOption("1");
    await pageButton(page, "2 pm").click();
    await page.locator("dialog .days-off summary").click();
    await page.locator("dialog .days-off button").last().click();
    await audit(page);
    await pageButton(page, "Save hours").click();
    await expect(page.locator(".hours-confirm")).toBeVisible();
    const live = await (await request.get("/api/catalog")).json();
    expect(live.teachers[0].customHours["1"]).toContain(14);
    expect(live.teachers[0].closedDates).toHaveLength(1);
    await expect(page.locator(".status-requested")).toContainText("Reply needed");
    await pageButton(page, "Edit availability").click();
    await page.getByLabel("Set hours for").selectOption("1");
    await pageButton(page, "Use regular hours").click();
    await page.locator("dialog .days-off summary").click();
    await page.locator("dialog .days-off button[aria-pressed=true]").click();
    await pageButton(page, "Save hours").click();
    await expect(page.locator(".hours-confirm")).toBeVisible();
    await expect(page.locator(".reservation")).toContainText("12 lessons · $360 USD");
    await pageButton(page, "Accept request").click();
    await pageButton(page, /Preparation for the student/).click();
    await page.locator(".decision-confirm textarea").fill("Bring a recent essay.");
    await pageButton(page, "Confirm lesson").click();
    await expect(page.locator(".reservation")).toContainText("student@example.test");
    await page.setExtraHTTPHeaders(session("student"));
    await load(page, "plan");
    await expect(page.locator(".reservation")).toContainText("teacher@example.test");
    await expect(page.locator(".preparation")).toContainText("Bring a recent essay.");
    expect(await proposals(".reservation")).toEqual(expected);
    await expect(page.locator(".lesson-metadata")).toContainText(selectedTime);
    await expect(page.locator(".possible-time")).toHaveCount(0);
    await expect(page.locator("#top-match")).toContainText("Time for a new booking");
    await expect(page.getByRole("link", { name: "Add to calendar" })).toHaveAttribute(
      "download",
      "bandwise-lesson.ics",
    );
    const eventBody = async (label: string) =>
      decodeURIComponent((await page.getByRole("link", { name: label }).getAttribute("href"))!);
    const englishEvent = await eventBody("Add to calendar");
    await page.locator("header .language-switch").click();
    await expect(page.locator(".reservation")).toContainText("12 节课 · $360 USD");
    const chineseEvent = await eventBody("添加到日历");
    expect(chineseEvent).toContain("SUMMARY:Bandwise 雅思课程");
    expect(chineseEvent.match(/DT(?:START|END):\d+T\d+Z/g)).toEqual(
      englishEvent.match(/DT(?:START|END):\d+T\d+Z/g),
    );
    await page.locator("header .language-switch").click();
    await pageButton(page, "Cancel lesson").click();
    await pageButton(page, "Confirm cancellation").click();
    await expect(page.locator(".reservation")).toContainText("Cancelled");
    await expect(page.locator(".possible-time").first()).toBeVisible();
  });

  test("server rejects irrelevant profiles, self-booking, changed rates and simultaneous duplicate slots", async ({
    request,
  }) => {
    const t = (await (await request.get("/api/catalog")).json()).teachers[0];
    const slot = availableSlots(t, Date.now())[1];
    const data = {
      teacherId: t.id,
      expectedRate: t.rate,
      starts: slot,
      kind: "lesson",
      studentName: "Test Student",
      goals: null,
      consent: true,
    };
    const send = (who: string, patch: Record<string, unknown> = {}) =>
      request.post("/api/reservations", { headers: session(who), data: { ...data, ...patch } });
    expect((await send("teacher")).status()).toBe(403);
    expect((await send("one", { teacherId: examples[0].id })).status()).toBe(400);
    expect((await send("one", { expectedRate: 5 })).status()).toBe(409);
    expect((await send("one", { starts: slot + 15 * 60_000 })).status()).toBe(409);
    expect(
      (
        await send("one", { kind: "course", goals: { ...exampleGoals, exam: "General Training" } })
      ).status(),
    ).toBe(409);
    for (const patch of [
      { courseBudget: 100 },
      { studyDays: [2] },
      { budget: 20 },
      { focus: ["Writing", "Reading"] },
    ]) {
      expect(
        (await send("one", { kind: "course", goals: { ...exampleGoals, ...patch } })).status(),
      ).toBe(409);
    }
    expect(
      (
        await send("one", {
          kind: "course",
          goals: { ...exampleGoals, evidence: [{ item: "unknown", correct: true }] },
        })
      ).status(),
    ).toBe(400);
    const focused = {
      ...exampleGoals,
      courseBudget: 60,
      lessonFocus: "Writing",
      lessonTopic: "argument",
    };
    expect((await send("one", { kind: "course", goals: focused })).status()).toBe(400);
    expect((await send("one", { goals: { ...focused, lessonTopic: "headings" } })).status()).toBe(400);
    expect((await send("one", { goals: { ...focused, courseBudget: 25 } })).status()).toBe(409);
    const trial = await send("trial", { goals: focused });
    expect(trial.status()).toBe(201);
    const trialAccount = (
      await (await request.get("/api/account", { headers: session("trial") })).json()
    ).account;
    expect(trialAccount.bookings[0]).toMatchObject({
      course: "Writing focus lesson",
      lessons: 1,
      rate: 30,
      feedbackSkill: "Writing",
    });
    expect(
      (
        await request.patch("/api/reservations", {
          headers: session("trial"),
          data: { id: trialAccount.bookings[0].id, action: "cancel" },
        })
      ).status(),
    ).toBe(200);
    const competing = await Promise.all([send("one"), send("two")]);
    expect(competing.map((r) => r.status()).sort()).toEqual([201, 409]);
    const rows = (await (await request.get("/api/catalog")).json()).busy;
    expect(rows[t.id]).toEqual([slot]);
    expect(
      (
        await request.post("/api/checkout", {
          headers: session("one"),
          data: { id: crypto.randomUUID(), action: "open" },
        })
      ).status(),
    ).toBe(503);
    expect((await request.post("/api/stripe/webhook", { data: {} })).status()).toBe(404);
  });
});
test("large approved directories retain all results for search, sorting, filtering and comparison", async ({
  page,
  request,
}) => {
  const base = examples[0];
  for (let i = 0; i < 25; i++) {
    const headers = session("batch-coach-" + i);
    const profile = {
      name: "Teacher " + String(i + 1).padStart(2, "0"),
      country: base.country,
      qualification: base.qualification,
      years: base.years,
      rate: 15 + i,
      languages: base.languages,
      exams: base.exams,
      skills: base.skills,
      bio: base.bio,
      zone: base.zone,
      weekdays: base.weekdays,
      hours: base.hours,
    };
    const response = await request.post("/api/applications", {
      headers,
      data: { profile, consent: true, version: null },
    });
    expect(response.status()).toBe(201);
    const { account } = await (await request.get("/api/account", { headers })).json();
    const { id, submitted } = account.application;
    const approved = await request.patch("/api/applications", {
      headers: session("reviewer"),
      data: { id, version: submitted, action: "approve" },
    });
    expect(approved.status()).toBe(200);
  }
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page, "teachers");
  await page.getByLabel("Sort teachers").selectOption("price");
  await expect(page.locator(".teacher-card")).toHaveCount(12);
  await expect(page.locator(".teacher-card").first()).toContainText("Teacher 01");
  await expect(pageButton(page, "Previous page")).toBeDisabled();
  await pageButton(page, "Next page").click();
  await expect(page.locator(".teacher-grid")).toBeFocused();
  await expect(page.locator(".teacher-card").first()).toContainText("Teacher 13");
  await pageButton(page, "Next page").click();
  await expect(pageButton(page, "Next page")).toBeDisabled();
  await expect(page.locator(".teacher-card").last()).toContainText("Teacher 25");
  await checkLayout(page);
  await pageButton(page, "Compare teachers").click();
  expect(await page.getByLabel("First teacher").locator("option").count()).toBeGreaterThanOrEqual(25);
  await pageButton(page, "Close comparison").click();
  await page.getByLabel("Search teachers").fill("Teacher 05");
  await expect(page.locator(".teacher-card")).toHaveCount(1);
  await expect(page.locator(".teacher-card")).toContainText("Teacher 05");
  await expect(pageButton(page, "Next page")).toHaveCount(0);
  await pageButton(page, "Clear filters").first().click();
  await page.getByLabel("Maximum lesson price").selectOption("25");
  await expect(page.locator(".teacher-card")).toHaveCount(11);
  await checkLayout(page);
  await page.evaluate((plan) => localStorage.setItem("bw.plan", JSON.stringify(plan)), {
    ...demoGoals,
    budget: 50,
  });
  await load(page, "plan");
  await expect(page.locator(".match-row")).toHaveCount(3);
  await pageButton(page, /Show 12 more/).click();
  await expect(page.locator(".match-row")).toHaveCount(15);
  await pageButton(page, /Start with one skill/).click();
  await expect(page.locator(".focus-list button")).toHaveCount(8);
  await pageButton(page, /More teachers/).click();
  await expect(page.locator(".focus-list button")).toHaveCount(20);
  await checkLayout(page);
});
