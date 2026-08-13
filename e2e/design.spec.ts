import { expect, test, type Page } from "@playwright/test";

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

// Tailwind's `sm` breakpoint, which the shell's collapse behaviour is written against.
const SM = 640;

/**
 * Every depth cue a flat design rules out, read off every element the shell paints.
 * Scanning the whole subtree rather than a hand-listed set means a shadow added later
 * to any element fails this, not just one someone remembered to name here.
 */
function depthCues(page: Page) {
  return page.evaluate(() => {
    const offenders: string[] = [];
    const elements = [document.body, ...Array.from(document.body.querySelectorAll("*"))];

    for (const element of elements) {
      const style = getComputedStyle(element);
      // `getAttribute`, not `className`: on SVG elements the latter is an
      // SVGAnimatedString and would stringify to "[object SVGAnimatedString]".
      const where = `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? "(no class)"}`;

      // `background-image` covers gradients: a gradient is an image, not a colour.
      const flat: [string, string][] = [
        ["box-shadow", style.boxShadow],
        ["text-shadow", style.textShadow],
        ["background-image", style.backgroundImage],
      ];

      for (const [property, value] of flat) {
        if (value !== "none") offenders.push(`${where} has ${property}: ${value}`);
      }

      const corners: [string, string][] = [
        ["border-top-left-radius", style.borderTopLeftRadius],
        ["border-top-right-radius", style.borderTopRightRadius],
        ["border-bottom-left-radius", style.borderBottomLeftRadius],
        ["border-bottom-right-radius", style.borderBottomRightRadius],
      ];

      for (const [property, value] of corners) {
        if (value !== "0px") offenders.push(`${where} has ${property}: ${value}`);
      }
    }

    return offenders;
  });
}

/** Reads the palette off the elements a user actually sees colour on. */
function palette(page: Page) {
  return page.evaluate(() => {
    const samples: { label: string; property: string; value: string }[] = [];

    const targets: [string, string, string[]][] = [
      ["page", "body", ["background-color", "color"]],
      ["header", "header", ["background-color", "border-bottom-color"]],
      ["brand", "header span", ["color"]],
      ["body copy", "main p", ["color"]],
      ["heading", "main h1", ["color"]],
      [
        "current link",
        'nav[aria-label="Primary"] a[aria-current="page"]',
        ["color", "background-color"],
      ],
      [
        "other link",
        'nav[aria-label="Primary"] a:not([aria-current])',
        ["color", "background-color"],
      ],
      [
        "hamburger",
        'nav[aria-label="Primary"] button',
        ["color", "border-top-color", "background-color"],
      ],
    ];

    for (const [label, selector, properties] of targets) {
      const element = document.querySelector(selector);
      if (!element) continue;

      const style = getComputedStyle(element);
      for (const property of properties) {
        samples.push({ label, property, value: style.getPropertyValue(property) });
      }
    }

    return samples;
  });
}

/** `rgb(82, 82, 82)` and `rgb(82 82 82 / 0.5)` both parse; Chromium emits either form. */
function parseRgb(value: string) {
  const inside = value.match(/rgba?\(([^)]+)\)/);
  if (!inside) return null;

  const [r, g, b, a = 1] = inside[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number.parseFloat);

  return { r, g, b, a };
}

test.describe("at 1280px", () => {
  test.use({ viewport: DESKTOP });

  test("TEST-1.TC5 · the design is flat: no shadows, gradients or rounded corners", async ({
    page,
  }) => {
    await page.goto("/");

    expect(await depthCues(page), "the desktop shell paints a depth cue").toEqual([]);

    // A flat design still has to separate the header from the page somehow. Proving it
    // does so with a border is what stops "flat" from meaning "no visible structure".
    const headerBorder = await page.evaluate(() => {
      const style = getComputedStyle(document.querySelector("header")!);
      return {
        width: style.borderBottomWidth,
        style: style.borderBottomStyle,
      };
    });

    expect(headerBorder.style).toBe("solid");
    expect(Number.parseFloat(headerBorder.width)).toBeGreaterThan(0);
  });

  test("TEST-1.TC6 · the palette is gray: every colour is achromatic", async ({ page }) => {
    await page.goto("/");

    const samples = await palette(page);

    // Guards against the selectors silently matching nothing and the loop below
    // asserting over an empty list.
    expect(samples.length, "no colours were sampled").toBeGreaterThanOrEqual(8);

    const opaque = samples
      .map((sample) => ({ ...sample, rgb: parseRgb(sample.value) }))
      .filter((sample) => sample.rgb !== null && sample.rgb.a > 0);

    expect(opaque.length, "every sampled colour was transparent").toBeGreaterThanOrEqual(6);

    for (const { label, property, value, rgb } of opaque) {
      const spread = Math.max(rgb!.r, rgb!.g, rgb!.b) - Math.min(rgb!.r, rgb!.g, rgb!.b);

      // 0 is a true gray. A tinted gray such as Tailwind's `slate-600` (#475569)
      // spreads 34, so this rejects the blue-grays while tolerating rounding.
      expect(
        spread,
        `${label}'s ${property} is ${value}, which is tinted rather than gray`,
      ).toBeLessThanOrEqual(8);
    }

    // A palette, not a single flat colour repeated everywhere.
    const distinct = new Set(opaque.map((sample) => sample.value));
    expect(distinct.size, `only ${distinct.size} distinct colours`).toBeGreaterThanOrEqual(3);
  });
});

test.describe("styling", () => {
  test("TEST-1.TC7 · Tailwind CSS styles the shell", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");

    // A stylesheet is actually linked and served, rather than the page being unstyled.
    const stylesheets = await page.evaluate(() =>
      Array.from(document.querySelectorAll('link[rel="stylesheet"]')).length,
    );
    expect(stylesheets, "no stylesheet is linked").toBeGreaterThan(0);

    // 1. Preflight. Tailwind's base layer zeroes the margin browsers put on headings;
    //    unstyled, an <h1> carries a 0.67em block margin. The <h1> is used rather than
    //    the <p>, which sets its own margin with `mt-3`.
    const headingMargin = await page.evaluate(
      () => getComputedStyle(document.querySelector("main h1")!).marginTop,
    );
    expect(headingMargin, "Tailwind's preflight is not applied").toBe("0px");

    // 2. Utilities. The class names are asserted alongside the values they produce, so
    //    hand-written CSS that merely happened to agree on the numbers would not pass.
    const main = page.getByRole("main");
    await expect(main).toHaveClass(/max-w-5xl/);
    await expect(main).toHaveClass(/px-4/);

    const computed = await page.evaluate(() => {
      const style = getComputedStyle(document.querySelector("main")!);
      const heading = getComputedStyle(document.querySelector("main h1")!);
      return {
        maxWidth: style.maxWidth,
        paddingLeft: style.paddingLeft,
        headingSize: heading.fontSize,
        headingWeight: heading.fontWeight,
      };
    });

    expect(computed.maxWidth, "max-w-5xl should be 64rem").toBe("1024px");
    expect(computed.paddingLeft, "px-4 should be 1rem").toBe("16px");
    expect(computed.headingSize, "text-2xl should be 1.5rem").toBe("24px");
    expect(computed.headingWeight, "font-semibold should be 600").toBe("600");
  });

  test("TEST-1.TC7 · the responsive prefix uses Tailwind's 640px sm breakpoint", async ({
    page,
  }) => {
    await page.goto("/");

    const links = page.getByRole("navigation", { name: "Primary" }).getByRole("link", {
      name: "About",
    });

    // One pixel below `sm` the utility must not have applied yet...
    await page.setViewportSize({ width: SM - 1, height: 800 });
    await expect(links).toBeHidden();

    // ...and exactly at it, it must. That pins the breakpoint to Tailwind's scale
    // rather than to a hand-rolled media query that happens to be nearby.
    await page.setViewportSize({ width: SM, height: 800 });
    await expect(links).toBeVisible();
  });
});

test.describe("at 390px", () => {
  test.use({ viewport: PHONE });

  test("TEST-1.TC5 · the open drawer is flat too", async ({ page }) => {
    await page.goto("/");

    expect(await depthCues(page), "the phone shell paints a depth cue").toEqual([]);

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByRole("link").first(),
    ).toBeVisible();

    // The drawer is the one element most likely to reach for a shadow to lift itself
    // off the page, so it is scanned in its open state specifically.
    expect(await depthCues(page), "the open drawer paints a depth cue").toEqual([]);
  });

  test("TEST-1.TC6 · the phone palette is gray, including the hamburger", async ({
    page,
  }) => {
    await page.goto("/");

    const hamburger = await page.evaluate(() => {
      const style = getComputedStyle(
        document.querySelector('nav[aria-label="Primary"] button')!,
      );
      return { color: style.color, border: style.borderTopColor };
    });

    for (const [property, value] of Object.entries(hamburger)) {
      const rgb = parseRgb(value);
      expect(rgb, `the hamburger's ${property} did not parse: ${value}`).not.toBeNull();

      const spread = Math.max(rgb!.r, rgb!.g, rgb!.b) - Math.min(rgb!.r, rgb!.g, rgb!.b);
      expect(spread, `the hamburger's ${property} is ${value}, which is tinted`).toBeLessThanOrEqual(
        8,
      );
    }
  });
});
