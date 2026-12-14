// Lead a presenter through the short path first. Only the second pass adds
// evidence. This fixture is never imported into a teacher's form.
import { demoLabels } from "./demo-labels.mjs";

export async function showTeacherSignup(page, zh, inspect) {
  const l = demoLabels(zh);
  const choose = (name) => page.getByRole("button", { name: l(name), exact: true }).click();
  await page.locator("#teacher-name").waitFor();
  await inspect("signup-start", "41-New-teacher");
  await choose("Use sample details");
  await choose("Continue");
  await inspect("signup-teaching");
  await choose("Continue");
  await page.locator(".chosen-hours").waitFor();
  await inspect("signup-review", "42-Listing-check");
  await page.locator(".consent input").check();
  await choose("Try submitting");
  await page.locator(".registration-result").waitFor();
  await inspect("signup-skip");
  await choose("Add a teaching reply");
  await page.locator("#example-Writing>summary").click();
  await page.locator("#example-Writing .example-method button").nth(1).click();
  await page
    .locator("#reply-Writing")
    .fill("Who could cycle safely to school? How would a protected lane help them?");
  await page
    .locator("#translation-Writing")
    .fill("谁可以更安全地骑车上学？自行车专用道会怎样帮助他们？");
  await page.locator(".anonymous-reply summary").click();
  await inspect("signup-reply");
  await page.locator("dialog .consent input").check();
  await choose("Simulate approval");
  await page.locator(".impact-test blockquote").waitFor();
  await inspect("signup-impact", "43-Style-fit");
  await choose("Open student view");
  await page.locator("dialog .published-replies>summary").click();
  await page.locator("dialog .style-sources>summary").click();
  await inspect("signup-student", "44-Student-view");
  await page.keyboard.press("Escape");
}
