import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { type Teacher } from "../lib/model";

const base = pathToFileURL(resolve("outputs/Bandwise-Demo.html")).href;
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
const toggle = (p: Page) => p.locator("header .language-switch").click();
const session = (user: string) => ({
  "oai-authenticated-user-id": "test-" + user,
  "oai-authenticated-user-email": user + "@example.test",
});
const draftReply = "Who could cycle safely to school? How would a protected lane help them?";
const zhReply = "谁可以更安全地骑车上学？自行车专用道会怎样帮助他们？";
test.use({ reducedMotion: "reduce" });
async function accessibility(p: Page) {
  const { violations } = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
}
async function fits(p: Page) {
  await expect
    .poll(() =>
      p.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll("dialog[open]")].every(
          (e) => e.scrollWidth <= e.clientWidth + 1,
        ),
      ),
    )
    .toBe(true);
}
const setUpReply = async (page: Page) => {
  await page.locator("#example-Writing>summary").click();
  await page.getByRole("button", { name: /Guided questions.*Ask/ }).click();
  await page.locator("#reply-Writing").fill(draftReply);
  await page.locator("#translation-Writing").fill(zhReply);
};
test("a new teacher can show a single reply, try the student side and answer a request in the bilingual demo", async ({
  page,
  context,
}) => {
  await context.setOffline(true);
  await page.setViewportSize({ width: 375, height: 736 });
  const network: string[] = [],
    errors: string[] = [];
  page.on("request", (r) => {
    if (r.url().startsWith("http")) network.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "?lang=en&replay=proposal#teach");
  await page.locator(".teacher-ctas [href='#apply-demo']").click();
  await expect(page.locator("#teacher-years")).toHaveCount(0);
  await expect(page.locator("#teacher-name")).toHaveValue("");
  await button(page, "Use sample details").click();
  await button(page, "Continue").click();
  await expect(page.locator("#teacher-qualification")).toHaveValue("CELTA");
  await expect(page.locator(".teaching-extras")).not.toHaveAttribute("open", "");
  await page.locator(".example-editor>summary").click();
  await setUpReply(page);
  await page.locator(".anonymous-reply summary").click();
  await expect(page.locator(".anonymous-reply")).toContainText(draftReply);
  await expect(page.locator(".anonymous-reply")).not.toContainText("Alex Lin");
  await toggle(page);
  await expect(page.locator(".anonymous-reply")).toContainText(zhReply);
  await fits(page);
  await button(page, "退出").click();
  await page.locator(".register-entry").click();
  await expect(page.locator(".draft-note")).toBeVisible();
  await button(page, "下一步").click();
  await expect(page.locator(".summary-intro")).toContainText("学术类");
  await expect(page.locator(".summary-examples")).toContainText("写作 · 提问引导");
  await expect(page.locator(".listing-review")).toContainText("未来 15 天有 19 个首课时段");
  await expect(page.locator(".listing-review")).toContainText("至少提前 12 小时");
  await toggle(page);
  await expect(page.locator(".summary-intro")).toContainText("IELTS Academic");
  await expect(page.locator(".listing-review")).toContainText("19 possible starts in the next 15 days");
  await expect(page.locator(".listing-review")).toContainText("at least 12 hours ahead");
  await page.locator(".consent input").check();
  await button(page, "Try submitting").click();
  await expect(page.locator(".registration-card")).toContainText("Alex Lin");
  await expect(page.locator(".impact-readout")).toContainText("adds 6 points");
  await button(page, "Worked example").click();
  await expect(page.locator(".impact-readout")).toContainText("no penalty");
  await button(page, "Speaking").click();
  await expect(page.locator(".impact-readout")).toContainText("No Speaking reply");
  await fits(page);
  await button(page, "Open student view").click();
  await expect(page.locator("dialog")).toContainText("Alex Lin");
  await page.locator(".published-replies>summary").click();
  await expect(page.locator(".published-replies")).toContainText(draftReply);
  await expect(page.locator(".published-replies")).toContainText("Demo replies");
  await button(page, "Try booking").click();
  await button(page, "Review booking").click();
  await button(page, "Confirm demo").click();
  await button(page, "See the teacher side").click();
  await expect(page.locator(".teacher-demo-head")).toContainText("Alex");
  await button(page, "Accept request").click();
  await button(page, "Confirm lesson").click();
  await page.getByRole("link", { name: "See student update" }).click();
  await expect(page.locator(".demo-request .status-accepted")).toBeVisible();
  await expect(page.locator(".demo-request")).toContainText("Alex Lin");
  await button(page, "Reset demo").click();
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await expect(page.locator(".register-entry")).toContainText("Try teacher signup");
  await page.locator(".register-entry").click();
  await expect(page.locator("#teacher-name")).toHaveValue("");
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(
    "Alex Lin",
  );
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});
test("a teacher's last opening gives the student one correctly priced lesson on day 15", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto(base + "?lang=en&replay=proposal#apply-demo");
  await button(page, "Use sample details").click();
  await button(page, "Continue").click();
  await button(page, "Continue").click();
  await page.locator(".days-off > summary").click();
  for (const day of [14, 16, 19, 21, 23, 26])
    await page.locator(`.days-off [data-date="2026-12-${day}"]`).click();
  await expect(page.locator(".listing-review")).toContainText("1 possible start in the next 15 days");
  await page.locator(".consent input").check();
  await button(page, "Try submitting").click();
  await button(page, "Open student view").click();
  const modal = page.locator("dialog[open]");
  await expect(modal).toContainText("Single lesson available after the first two weeks");
  await expect(modal).not.toContainText("$348");
  await button(page, "Try booking").click();
  await expect(modal).toContainText("Single lesson only");
  await expect(modal.locator(".booking-kind")).toHaveCount(0);
  await button(page, "Review booking").click();
  await expect(modal).toContainText("1 × 50-minute lesson at $29 each");
  await expect(modal.locator(".booking-bottom")).toContainText("$29 USD");
  await button(page, "Confirm demo").click();
  await expect(modal).toContainText("1 lesson · $29 USD");
  await expect(modal).toContainText("Dec 28");
  await fits(page);
});

test("drafting a bio, exploring a style and shortcut hours require no teaching example", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 670 });
  await page.goto("/?lang=en#apply-demo");
  await page.locator("#teacher-name").fill("Wen Liu");
  await page.locator("#teacher-country").fill("China");
  await button(page, "Continue").click();
  await expect(page.locator("#teacher-rate")).toHaveValue("");
  await expect(page.locator("#teacher-years")).toHaveValue("");
  await page.locator("#teacher-qualification").fill("TESOL");
  await page.locator("#teacher-years").fill("0");
  await page.locator("#teacher-rate").fill("27");
  await button(page, "Academic").click();
  await button(page, "Reading").click();
  await page.locator("#example-editor>summary").click();
  await page.locator("#example-Reading>summary").click();
  await page.getByRole("button", { name: /Step-by-step practice.*exercise/ }).click();
  await expect(page.locator(".author-cue")).toContainText("contradiction");
  await toggle(page);
  await fits(page);
  await accessibility(page);
  await toggle(page);
  await accessibility(page);
  await button(page, "Continue").click();
  await page.locator(".weekly-presets button").last().click();
  await expect(page.locator(".chosen-hours")).toContainText("Sat");
  await button(page, "Undo").click();
  await expect(page.locator(".teach-days [aria-pressed=true]")).toHaveCount(0);
  await page.locator(".weekly-presets button").first().click();
  await expect(button(page, "Adjust hours")).toBeFocused();
  await button(page, "Adjust hours").click();
  await expect(page.locator(".teach-hours [aria-pressed=true]")).toHaveCount(2);
  await expect(page.locator(".listing-review")).toContainText("4 weekly starts");
  await expect(page.locator(".summary-examples")).toContainText("No sample yet");
  await expect(page.locator(".application-summary")).toContainText("Languages · English");
  await expect(page.locator(".application-summary")).not.toContainText("Mandarin");
  await button(page, "Review & confirm").click();
  await expect(page.locator(".application-summary h2")).toBeFocused();
  await button(page, "Edit introduction").click();
  await expect(page.locator("#teacher-bio")).toBeFocused();
  await expect(page.locator("#teacher-bio")).toHaveValue(/Reading/);
  await page
    .locator("#teacher-bio")
    .fill(
      "We can work on how an author develops a topic across a long passage, using your recent exam attempts.",
    );
  await button(page, "Step 3, Availability").click();
  await expect(page.locator(".summary-intro")).toContainText("across a long passage");
  await page.locator(".consent input").check();
  await button(page, "Try submitting").click();
  await expect(page.locator(".impact-readout")).toContainText("No Reading reply");
  await fits(page);
  await accessibility(page);
  await toggle(page);
  await expect(page.locator(".impact-readout")).toContainText("还没有提供阅读讲解");
  await toggle(page);
  await button(page, "Add a teaching reply").click();
  await page.locator("#example-Reading>summary").click();
  await page.getByRole("button", { name: /Step-by-step practice.*exercise/ }).click();
  const reading =
    "Underline the date, then look for when the repairs began. If you cannot find the start, can you tell how long they took?";
  await page.locator("#reply-Reading").fill(reading);
  await page.keyboard.press("Escape");
  await expect(button(page, "Keep editing")).toBeFocused();
  await button(page, "Keep editing").click();
  await expect(page.locator("#reply-Reading")).toHaveValue(reading);
  await page.locator("dialog .consent input").check();
  await button(page, "Simulate approval").click();
  await expect(page.locator(".impact-test blockquote")).toContainText(reading);
  await expect(page.locator(".impact-readout")).toContainText("matches this preference");
  await page.getByRole("link", { name: "Match lab", exact: true }).click();
  await expect(page.locator(".lab-next")).toContainText("includes your demo listing");
  await button(page, "Explore this plan").click();
  await page.getByRole("link", { name: "Teacher", exact: true }).click();
  await page.locator(".register-entry").click();
  await expect(page.locator(".impact-test blockquote")).toContainText(reading);
  await toggle(page);
  await fits(page);
  await button(page, "退出演示").click();
  expect(await page.evaluate(() => sessionStorage.getItem("bw.application"))).toBeNull();
});
test("a teacher registers without a reply, then revises one privately and a student sees only the approved text", async ({
  page,
  request,
}) => {
  test.setTimeout(70000);
  await page.setViewportSize({ width: 390, height: 844 });
  const author = session("signup-lin"),
    reviewer = session("reviewer");
  const load = async (view: string, user: Record<string, string>, lang = "en") => {
    await page.setExtraHTTPHeaders(user);
    await page.goto("/?lang=" + lang + "&at=" + crypto.randomUUID() + "#" + view);
  };
  const readAccount = async () =>
    (await (await request.get("/api/account", { headers: author })).json()).account.application;
  const catalog = async () => (await (await request.get("/api/catalog")).json()).teachers as Teacher[];
  try {
    await load("teach", author);
    await button(page, "Apply to teach").click();
    await page.getByLabel("Public name").fill("Shan Lin");
    await page.getByLabel("Country").fill("United Kingdom");
    await button(page, "+ Add Mandarin").click();
    await button(page, "Continue").click();
    await page.locator("#teacher-qualification").fill("CELTA");
    await page.locator("#teacher-years").fill("6");
    await page.locator("#teacher-rate").fill("26");
    await button(page, "Academic").click();
    await button(page, "Writing").click();
    await button(page, "Continue").click();
    await page.locator(".weekly-presets button").first().click();
    await page.locator(".consent input").check();
    await button(page, "Submit application").click();
    await expect(page.getByText("Under review")).toBeVisible();
    const teacher = await readAccount();
    expect(teacher.profile.demonstrations).toBeUndefined();
    expect(teacher.profile.bioZh).toContain("写作");
    expect(teacher.profile.methods).toBeUndefined();
    expect((await catalog()).some((t) => t.id === teacher.id)).toBe(false);
    const decision = await request.patch("/api/applications", {
      headers: reviewer,
      data: { id: teacher.id, version: teacher.submitted, action: "approve" },
    });
    expect(decision.ok()).toBe(true);
    await load("teach", author);
    // A separate, unsent price edit must not be lost or published by reply review.
    await button(page, "Edit profile").click();
    await button(page, "Continue").click();
    await page.locator("#teacher-rate").fill("38");
    await button(page, "Save & exit").click();
    await expect(button(page, "Resume application")).toBeVisible();
    await button(page, "Add a teaching reply").click();
    await setUpReply(page);
    await page.locator("dialog .consent input").check();
    await fits(page);
    await accessibility(page);
    await button(page, "Send replies for review").click();
    await expect(page.locator(".manage-replies")).toContainText("Replies under review");
    await button(page, "View submission").click();
    await button(page, "Withdraw replies").click();
    await page.keyboard.press("Escape");
    await button(page, "View submission").click();
    await expect(button(page, "Withdraw replies")).toBeVisible();
    await page.keyboard.press("Escape");
    const waiting = (await catalog()).find((t) => t.id === teacher.id)!;
    expect(waiting).toBeTruthy();
    expect(waiting.demonstrations).toBeUndefined();
    await load("review", reviewer);
    await expect(page.locator(".review-proposal")).toContainText(draftReply);
    await button(page, "Request a revision").click();
    await page.locator(".review-proposal select").selectOption("translation");
    await fits(page);
    await accessibility(page);
    await button(page, "Confirm revision request").click();
    await expect(page.locator(".review-proposal")).toHaveCount(0);
    await load("teach", author, "zh");
    await expect(page.locator(".manage-replies")).toContainText("请核对中文译文");
    await button(page, "修改讲解").click();
    await page.locator("#example-Writing>summary").click();
    await expect(page.locator("#reply-Writing")).toHaveValue(draftReply);
    await page
      .locator("#translation-Writing")
      .fill("哪些学生能更安全地骑车上学？自行车专用道怎么帮助他们？");
    await page.locator("dialog .consent input").check();
    await button(page, "提交讲解审核").click();
    await expect(page.locator(".manage-replies")).toContainText("新讲解审核中");
    await load("review", reviewer);
    await button(page, "Approve replies").click();
    await button(page, "Confirm publishing replies").click();
    await expect(page.locator(".review-proposal")).toHaveCount(0);
    await load("teach", author);
    await button(page, "Resume application").click();
    await expect(page.locator("#teacher-rate")).toHaveValue("38");
    await page.locator("#example-editor>summary").click();
    await page.locator("#example-Writing>summary").click();
    await expect(page.locator("#reply-Writing")).toHaveValue(draftReply);
    expect((await catalog()).find((t) => t.id === teacher.id)?.rate).toBe(26);
    await load("teachers", session("learner-lin"));
    await button(page, "Shan Lin").click();
    await page.locator("dialog .published-replies summary").first().click();
    await expect(page.locator(".published-replies")).toContainText("The teacher wrote");
    await expect(page.locator(".published-replies")).toContainText(draftReply);
    await page.locator("dialog .language-switch").click();
    await expect(page.locator(".published-replies")).toContainText("哪些学生能更安全地骑车上学");
    await page.locator("dialog .style-sources summary").click();
    await expect(page.locator("dialog .style-sources")).toContainText("最多 6 分");
    await fits(page);
  } finally {
    const current = await readAccount();
    if (current?.status === "approved" || current?.status === "pending") {
      const response = await request.patch("/api/applications", {
        headers: author,
        data: {
          id: current.id,
          version: current.submitted,
          action: current.status === "approved" ? "pause" : "withdraw",
        },
      });
      expect(response.ok()).toBe(true);
    }
  }
});

test("a reviewer can list a qualified applicant while privately returning the initial example", async ({
  page,
  request,
}) => {
  const author = session("signup-mai"),
    reviewer = session("reviewer");
  const readAccount = async () =>
    (await (await request.get("/api/account", { headers: author })).json()).account.application;
  const profile = {
    name: "Sophie Mai",
    country: "Canada",
    languages: "English",
    years: 7,
    qualification: "TESOL",
    exams: ["Academic"],
    skills: ["Writing"],
    rate: 30,
    weekdays: [1, 2, 3, 4, 5],
    hours: [12],
    zone: "UTC",
    bio: "We check the link between an argument and a specific example in IELTS essays.",
    demonstrations: [{ skill: "Writing", style: "drill", reply: draftReply }],
  };
  try {
    const applied = await request.post("/api/applications", {
      headers: author,
      data: { profile, version: null, consent: true },
    });
    expect(applied.ok()).toBe(true);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.setExtraHTTPHeaders(reviewer);
    await page.goto("/?lang=en#review");
    await button(page, "Approve profile, return replies").click();
    const publish = button(page, "List without replies");
    await expect(publish).toBeDisabled();
    await page.locator(".revision-reason select").selectOption("approach");
    await expect(page.locator(".revision-reason small")).toContainText("actually uses");
    await fits(page);
    await accessibility(page);
    await publish.click();
    await expect(page.locator(".application-panel")).toHaveCount(0);
    const app = await readAccount();
    expect(app.status).toBe("approved");
    expect(app.replyReview.reason).toBe("approach");
    const live = (await (await request.get("/api/catalog")).json()).teachers.find(
      (t: Teacher) => t.id === app.id,
    );
    expect(live.name).toBe("Sophie Mai");
    expect(live.demonstrations).toBeUndefined();
    expect(live.replyReview).toBeUndefined();
    await page.setExtraHTTPHeaders(author);
    await page.goto("/?lang=zh#teach");
    await expect(page.locator(".manage-replies")).toContainText("根据实际讲解内容重新选择教法");
    await button(page, "修改讲解").click();
    await page.locator("#example-Writing>summary").click();
    await expect(page.locator("#reply-Writing")).toHaveValue(draftReply);
    await page.locator("dialog .consent input").check();
    await expect(button(page, "提交讲解审核")).toBeDisabled();
    await page.locator(".example-method button").nth(1).click();
    await expect(page.locator("dialog .consent input")).not.toBeChecked();
    await page.locator("dialog .consent input").check();
    await button(page, "提交讲解审核").click();
    await expect(page.locator(".manage-replies")).toContainText("新讲解审核中");
    expect((await readAccount()).replyReview.replies[0].style).toBe("guide");
  } finally {
    const current = await readAccount();
    if (current?.status === "pending" || current?.status === "approved") {
      const cleanup = await request.patch("/api/applications", {
        headers: author,
        data: {
          id: current.id,
          version: current.submitted,
          action: current.status === "pending" ? "withdraw" : "pause",
        },
      });
      expect(cleanup.ok()).toBe(true);
    }
  }
});

test("Maya sees the available writing evidence change as a teacher joins, sends a reply and exceeds her price limit", async ({
  page,
  context,
}) => {
  test.setTimeout(70000);
  await context.setOffline(true);
  await page.setViewportSize({ width: 390, height: 844 });
  const view = (name: string) => page.getByRole("link", { name, exact: true }).click();
  const click = (name: string) => button(page, name).click();
  const edit = async () => {
    await view("Teacher");
    await page.locator(".register-entry").click();
  };
  const submit = async () => {
    await page.locator(".consent input").check();
    await click("Try submitting");
    await expect(page.locator(".registration-result")).toBeVisible();
  };
  const coverage = async (count: string) => {
    await expect(page.locator(".profile-proof")).toBeVisible();
    if (await button(page, "See the evidence").isVisible()) await click("See the evidence");
    await expect(page.locator(".style-coverage")).toContainText(count + " eligible Writing teachers");
  };
  await page.goto(base + "?lang=en&replay=proposal#demo");
  await page.locator(".demo-quick").click();
  await page.locator(".quick-round .practice-options button").first().click();
  await click("Next question");
  await page.locator(".quick-round .practice-options button").first().click();
  await click("Compare styles");
  await page.locator(".coach-picks button").nth(1).click();
  await click("See my matches");
  await coverage("2 of 4");
  await click("Adjust coaching preferences");
  await page.getByLabel("Writing · Explanation style").selectOption("drill");
  await click("Apply changes");
  await coverage("1 of 4");
  await click("Undo change");
  await coverage("2 of 4");
  await edit();
  await click("Use sample details");
  await click("Continue");
  await click("Continue");
  await submit();
  await view("Student");
  await coverage("2 of 5");
  await expect(page.locator(".style-coverage")).toContainText("1 has no Writing reply");
  await edit();
  await click("Add a teaching reply");
  await setUpReply(page);
  await page.locator("dialog .consent input").check();
  await click("Simulate approval");
  await expect(page.locator(".impact-test blockquote")).toBeVisible();
  await view("Student");
  await coverage("3 of 5");
  await edit();
  await click("Edit application");
  await click("Continue");
  await page.locator("#teacher-rate").fill("149");
  await click("Continue");
  await submit();
  await view("Student");
  await coverage("2 of 4");
  await expect(page.locator(".top-match h3")).toHaveText("Daniel Brooks");
});
