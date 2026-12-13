import { expect, type Page } from "@playwright/test";

// WebKit does not support a synthetic 302 in route.fulfill. Model the
// same-tab return through a local HTML page and check the destination first.
export async function mockPlanSignIn(page: Page, language: "en" | "zh") {
  const destination = "/?lang=" + language + "#plan";
  await page.route("**/signin-with-chatgpt?*", async (route) => {
    expect(new URL(route.request().url()).searchParams.get("return_to")).toBe(destination);
    await route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><script>location.replace(" + JSON.stringify(destination) + ")</script>",
    });
  });
}
