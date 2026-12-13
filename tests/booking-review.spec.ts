import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { demoGoals, type Profile } from "../lib/model";
import { examples } from "../lib/examples";
import { dateKey, scheduleOf } from "../lib/schedule";
import { mockPlanSignIn } from "./sign-in";

const session = (user: string) => ({
  "oai-authenticated-user-id": "test-" + user,
  "oai-authenticated-user-email": user + "@example.test",
});
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const { id: sampleId, portrait, sample, history, photo, ...base } = examples[0];
const profile = {
  ...base,
  name: "Robin Field",
  zone: "UTC",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  hours: [5, 6],
};

type Listing = { id: string; version: number };

async function reviseTeacher(
  request: APIRequestContext,
  user: string,
  { id, version }: Listing,
  change: Partial<Profile>,
) {
  const headers = session(user);
  const updated = await request.post("/api/applications", {
    headers,
    data: {
      profile: { ...profile, ...change },
      consent: true,
      version,
    },
  });
  expect(updated.status()).toBe(201);
  const { account } = await (await request.get("/api/account", { headers })).json();
  expect(
    (
      await request.patch("/api/applications", {
        headers: session("reviewer"),
        data: { id, version: account.application.submitted, action: "approve" },
      })
    ).ok(),
  ).toBeTruthy();
}

async function withTeacher(
  request: APIRequestContext,
  user: string,
  check: (listing: Listing) => Promise<void>,
) {
  const headers = session(user);
  const reviewer = session("reviewer");
  const submit = await request.post("/api/applications", {
    headers,
    data: { profile, consent: true, version: null },
  });
  expect(submit.status()).toBe(201);
  const { account } = await (await request.get("/api/account", { headers })).json();
  const listing = { id: account.application.id, version: account.application.submitted };
  const moderate = (action: string) =>
    request.patch("/api/applications", { headers: reviewer, data: { ...listing, action } });
  expect((await moderate("approve")).ok()).toBeTruthy();
  try {
    await check(listing);
  } finally {
    const current = await (await request.get("/api/account", { headers })).json();
    listing.version = current.account.application.submitted;
    if (current.account.application.status === "approved")
      expect((await moderate("pause")).ok()).toBeTruthy();
  }
}

test("the repeated 1 am hour stays distinguishable through booking and a language change", async ({
  page,
  request,
}) => {
  await withTeacher(request, "clock-change-tutor", async () => {
    await page.clock.setFixedTime(new Date("2027-11-06T13:00:00Z"));
    await page.setViewportSize({ width: 320, height: 740 });
    await page.addInitScript((g) => localStorage.setItem("bw.plan", JSON.stringify(g)), {
      ...demoGoals,
      zone: "America/New_York",
    });
    await page.goto("/?lang=en#plan");
    await page.locator(".plan-dates-link").click();
    await button(page, "Use this start time").click();
    await page.locator(".date-picker div button").first().click();
    const times = page.locator(".time-options button");
    await expect(times).toHaveCount(2);
    await expect(times.first()).toContainText("GMT-4");
    await expect(times.last()).toContainText("GMT-5");
    await times.last().click();
    await page.locator("dialog .language-switch").click();
    await expect(times.first()).toContainText("GMT-4");
    await expect(times.last()).toHaveAttribute("aria-pressed", "true");
    await expect(times.last()).toContainText("GMT-5");
    await button(page, "核对预约").click();
    await expect(page.locator(".booking-review")).toContainText("GMT-5");
    await page.locator("dialog .course-dates summary").click();
    const first = page.locator("dialog .course-dates time").first();
    await expect(first).toHaveAttribute("datetime", "2027-11-07T06:00:00.000Z");
    await expect(first).toContainText("GMT-5");
    expect(await page.locator("dialog").evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
  });
});

async function guestCourse(page: Page, student: string) {
  await page.addInitScript(
    (goals) => {
      if (location.protocol === "http:" && !localStorage.getItem("bw.plan"))
        localStorage.setItem("bw.plan", JSON.stringify(goals));
    },
    { ...demoGoals, zone: "UTC" },
  );
  await mockPlanSignIn(page, "en");
  await page.goto("/?lang=en#plan");
  await page.locator(".plan-dates-link").click();
  await button(page, "Use this start time").click();
  await button(page, "Review booking").click();
  await page.locator("dialog .course-dates summary").click();
  const schedule = page.locator("dialog .course-dates time");
  await expect(schedule).toHaveCount(12);
  const dates = await schedule.evaluateAll((times) => times.map((t) => t.getAttribute("datetime")!));
  await page.setExtraHTTPHeaders(session(student));
  return {
    dates,
    login: () => page.getByRole("dialog").getByRole("link", { name: "Sign in", exact: true }).click(),
  };
}

test("sign-in detects changes to later dates and keeps the original first lesson", async ({
  page,
  request,
}) => {
  const user = "guest-calendar-tutor";
  await withTeacher(request, user, async (listing) => {
    const { dates, login } = await guestCourse(page, "guest-calendar-learner");
    const unavailable = dateKey(Date.parse(dates[8]));
    const result = await request.put("/api/availability", {
      headers: session(user),
      data: { ...listing, schedule: { ...scheduleOf(profile), closedDates: [unavailable] } },
    });
    expect(result.ok()).toBeTruthy();
    await login();
    await expect(button(page, "Check new dates")).toBeVisible();
    await expect(page.locator("dialog .consent input")).not.toBeChecked();
    await button(page, "Check new dates").click();
    const updated = page.locator("dialog .course-dates time");
    await expect(updated).toHaveCount(12);
    await expect(updated.first()).toHaveAttribute("datetime", dates[0]);
    expect(
      await updated.evaluateAll((times) => times.map((t) => t.getAttribute("datetime")!.slice(0, 10))),
    ).not.toContain(unavailable);
    await button(page, "Review booking").click();
    await expect(button(page, "Send request")).toBeDisabled();
    expect(await page.evaluate(() => sessionStorage.getItem("bw.booking"))).toBeNull();
  });
});

test("a teacher who drops Writing cannot switch an open request to Speaking during sign-in", async ({
  page,
  request,
}) => {
  const user = "guest-skill-teacher";
  await withTeacher(request, user, async ({ id, version }) => {
    const { login } = await guestCourse(page, "guest-skill-student");
    await button(page, "Back").click();
    await page.locator(".booking-kind button").first().click();
    await button(page, "Review booking").click();
    await reviseTeacher(
      request,
      user,
      { id, version },
      { skills: ["Speaking"], expertise: [], demonstrations: [] },
    );
    await login();
    await expect(page.getByRole("alert")).toContainText("no longer teaches");
    await expect(button(page, "Send request")).toHaveCount(0);
    await page.locator("dialog .language-switch").click();
    await expect(page.getByRole("alert")).toContainText("不再教授");
    await page
      .locator("dialog .dialog-bottom")
      .getByRole("button", { name: "关闭", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      (await (await request.get("/api/account", { headers: session("guest-skill-student") })).json())
        .account.bookings,
    ).toHaveLength(0);
  });
});

test("a price change requires a fresh selection and never sends the old offer", async ({
  page,
  request,
}) => {
  const user = "guest-price-tutor";
  await withTeacher(request, user, async (listing) => {
    const { login } = await guestCourse(page, "guest-price-learner");
    const rate = profile.rate + 1;
    await reviseTeacher(request, user, listing, { rate });
    await login();
    await expect(page.getByRole("alert")).toContainText("price has changed");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem("bw.booking"))).toBeNull();
    await page.locator("header .language-switch").click();
    await expect(page.getByRole("alert")).toContainText("调整课价");
    await button(page, "关闭提示").click();
    await page.locator("header .language-switch").click();
    await page.locator(".plan-dates-link").click();
    await button(page, "Use this start time").click();
    await expect(page.locator("dialog .booking-bottom .price")).toContainText("$" + rate * 12 + " USD");
    await button(page, "Review booking").click();
    await expect(page.locator("dialog .consent input")).not.toBeChecked();
    const { account } = await (
      await request.get("/api/account", { headers: session("guest-price-learner") })
    ).json();
    expect(account.bookings).toHaveLength(0);
  });
});

test("sign-in never substitutes a different study plan edited in another tab", async ({
  page,
  request,
}) => {
  await withTeacher(request, "guest-plan-tutor", async () => {
    const { login } = await guestCourse(page, "guest-plan-learner");
    await page.evaluate(() => {
      const plan = JSON.parse(localStorage.getItem("bw.plan")!);
      localStorage.setItem("bw.plan", JSON.stringify({ ...plan, deadline: 2 }));
    });
    await login();
    await expect(page.getByRole("alert")).toContainText("Your study plan changed");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.locator("header .language-switch").click();
    await expect(page.getByRole("alert")).toContainText("学习计划已更改");
    expect(await page.evaluate(() => sessionStorage.getItem("bw.booking"))).toBeNull();
    await expect(page.locator(".plan-metrics")).toContainText("4 节");
  });
});

test("the single-lesson comparison only offers eligible authors and keeps the selected one after sign-in", async ({
  page,
  request,
}) => {
  await withTeacher(request, "focus-example-a", async () => {
    await withTeacher(request, "focus-example-b", async (listing) => {
      await page.addInitScript(
        (goals) => {
          if (location.protocol === "http:" && !localStorage.getItem("bw.plan"))
            localStorage.setItem("bw.plan", JSON.stringify(goals));
        },
        { ...demoGoals, focus: ["Writing"], zone: "UTC", courseBudget: 35 },
      );
      await mockPlanSignIn(page, "en");
      await page.goto("/?lang=en#plan");
      // Two listings with identical responses don't offer a meaningful comparison.
      await page.locator(".try-focus").click();
      await expect(page.locator(".focus-list button")).toHaveCount(2);
      await expect(button(page, "Compare lesson feedback")).toHaveCount(0);
      await page.keyboard.press("Escape");
      const different = examples.find((t) => t.id === "daniel")!;
      await reviseTeacher(request, "focus-example-b", listing, {
        name: "Chris Guide",
        rate: 25,
        demonstrations: different.demonstrations,
      });
      await page.reload();
      await page.locator(".try-focus").click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Practice topic").selectOption("argument");
      await button(page, "Compare lesson feedback").click();
      await dialog.getByRole("button", { name: "Reveal both without choosing" }).click();
      await expect(dialog.locator(".lesson-authors b")).toHaveCount(2);
      await expect(dialog).toContainText("Robin Field");
      await expect(dialog).toContainText("Chris Guide");
      await dialog
        .locator(".lesson-authors > div")
        .filter({ hasText: "Chris Guide" })
        .getByRole("button")
        .click();
      await expect(dialog.locator(".focus-tutor h3")).toHaveText("Chris Guide");
      await dialog.getByRole("button", { name: /See times .*25/ }).click();
      await dialog.locator("button.booking-suggest").click();
      await button(page, "Review booking").click();
      const headers = session("focus-buyer");
      await page.setExtraHTTPHeaders(headers);
      await dialog.getByRole("link", { name: "Sign in", exact: true }).click();
      await expect(dialog.locator(".consent input")).not.toBeChecked();
      await expect(dialog).toContainText("Chris Guide");
      await expect(dialog).toContainText("$25 USD");
      await dialog.getByLabel("Your name").fill("Jamie Student");
      await dialog.locator(".consent input").check();
      await button(page, "Send request").click();
      await expect(dialog).toContainText("Your teacher has your request");
      const { account } = await (await request.get("/api/account", { headers })).json();
      expect(account.bookings).toHaveLength(1);
      expect(account.bookings[0]).toMatchObject({
        teacherId: listing.id,
        rate: 25,
        lessons: 1,
        goals: { lessonFocus: "Writing", lessonTopic: "argument", courseBudget: 35 },
      });
      const plan = await page.evaluate(() => JSON.parse(localStorage.getItem("bw.plan")!));
      expect(plan.feedbackStyle).toBeUndefined();
      expect(plan.lessonFocus).toBeUndefined();
      expect(plan.courseBudget).toBe(35);
      const cancel = await request.patch("/api/reservations", {
        headers,
        data: { id: account.bookings[0].id, action: "cancel" },
      });
      expect(cancel.ok()).toBeTruthy();
    });
  });
});
