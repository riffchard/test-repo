import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const root = process.cwd();

/**
 * The App Router routes, read off disk rather than hardcoded: a page added later
 * without a placeholder has to fail this test instead of slipping past a fixed list.
 * The shell has no route groups or dynamic segments, so a folder name is its path.
 */
function routes() {
  const nested = readdirSync(join(root, "app"))
    .filter((entry) => statSync(join(root, "app", entry)).isDirectory())
    .filter((entry) => existsSync(join(root, "app", entry, "page.tsx")))
    .map((entry) => `/${entry}`);

  return ["/", ...nested];
}

test("TEST-1.TC12 · every page fills the content area with a placeholder", async ({
  page,
}) => {
  const paths = routes();
  expect(paths.length, "found no routes under app/").toBeGreaterThanOrEqual(3);

  const headings: string[] = [];

  for (const path of paths) {
    const response = await page.goto(path);

    expect(response?.status(), `${path} did not return 200`).toBe(200);

    // The placeholder belongs in the content area, so every assertion below is scoped
    // to `main`: copy sitting in the header would not be page content.
    const main = page.getByRole("main");
    await expect(main, `${path} has no content area`).toBeVisible();

    // It titles its page...
    const heading = main.getByRole("heading", { level: 1 });
    await expect(heading, `${path} has no <h1> in its content area`).toBeVisible();

    const title = (await heading.innerText()).trim();
    expect(title, `${path} has an empty <h1>`).not.toBe("");
    headings.push(title);

    // ...and says something under it, so the content area is not an empty box.
    const copy = main.locator("p").first();
    await expect(copy, `${path} has no placeholder copy`).toBeVisible();

    const words = (await copy.innerText()).trim();
    expect(words.length, `${path} has placeholder copy too thin to be content`).toBeGreaterThan(
      20,
    );
  }

  // One shared blob repeated on every route would satisfy the checks above while leaving
  // the pages indistinguishable; distinct headings prove each page has its own placeholder.
  expect(
    new Set(headings).size,
    `pages do not have their own placeholder: ${headings.join(", ")}`,
  ).toBe(paths.length);
});
