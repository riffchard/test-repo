import { expect, test, type Page } from "@playwright/test";

// 390px is the iPhone 12/13/14 width and the narrowest layout the shell targets.
// It sits below Tailwind's `sm` (640px), so the nav must be collapsed here.
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

const routes = ["/", "/about", "/settings"];
const linkLabels = ["Home", "About", "Settings"];

/**
 * The document is the element that scrolls, so its content width overflowing its
 * viewport width is what a sideways scrollbar actually means. `clientWidth` excludes
 * any vertical scrollbar, which keeps the comparison honest on both sides.
 */
function documentWidths(page: Page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
}

function primaryNav(page: Page) {
  return page.getByRole("navigation", { name: "Primary" });
}

test("TEST-1.TC1 · the home page renders and returns 200", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status(), "navigating to / produced no main-document response").toBe(200);

  // A 200 with a blank body would still be a broken shell, so assert the three
  // parts of it: the header, the primary navigation, and the content area.
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(primaryNav(page)).toBeAttached();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Home" })).toBeVisible();
});

test.describe("at 390px", () => {
  test.use({ viewport: PHONE });

  test("TEST-1.TC2 · no page overflows horizontally", async ({ page }) => {
    for (const route of routes) {
      await page.goto(route);

      const { scrollWidth, clientWidth, innerWidth } = await documentWidths(page);

      // Guards the assertion below against passing because the viewport never
      // narrowed: at a wide viewport almost nothing overflows.
      expect(innerWidth, `${route} was not measured at 390px`).toBe(PHONE.width);
      expect(
        scrollWidth,
        `${route} scrolls sideways: content is ${scrollWidth}px in a ${clientWidth}px viewport`,
      ).toBeLessThanOrEqual(clientWidth);
    }

    // The drawer is part of the 390px layout, so it has to stay inside it too.
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(primaryNav(page).getByRole("link").first()).toBeVisible();

    const open = await documentWidths(page);

    expect(
      open.scrollWidth,
      `the open drawer scrolls sideways: content is ${open.scrollWidth}px in a ${open.clientWidth}px viewport`,
    ).toBeLessThanOrEqual(open.clientWidth);
  });

  test("TEST-1.TC3 · the navigation sits behind a hamburger that reveals the links", async ({
    page,
  }) => {
    await page.goto("/");

    const nav = primaryNav(page);
    const hamburger = page.getByRole("button", { name: "Open menu" });

    // Collapsed: the hamburger is the only way in, and no link is reachable.
    await expect(hamburger).toBeVisible();
    await expect(hamburger).toHaveAttribute("aria-expanded", "false");
    for (const label of linkLabels) {
      await expect(nav.getByRole("link", { name: label })).toBeHidden();
    }

    await hamburger.click();

    // Opened: every link is revealed, and the button reports the new state.
    const opened = page.getByRole("button", { name: "Close menu" });
    await expect(opened).toHaveAttribute("aria-expanded", "true");
    for (const label of linkLabels) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }

    // Closing again proves the links were revealed by the hamburger rather than
    // being visible all along and the first assertion having raced the hydration.
    await opened.click();
    for (const label of linkLabels) {
      await expect(nav.getByRole("link", { name: label })).toBeHidden();
    }
  });
});

test.describe("at 1280px", () => {
  test.use({ viewport: DESKTOP });

  test("TEST-1.TC4 · the navigation links are visible without opening anything", async ({
    page,
  }) => {
    await page.goto("/");

    const nav = primaryNav(page);

    // Deliberately nothing is clicked before these assertions.
    for (const label of linkLabels) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }

    await expect(page.getByRole("button", { name: /menu/i })).toBeHidden();
  });
});
