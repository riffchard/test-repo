import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const root = process.cwd();

const read = (relativePath: string) => readFileSync(join(root, relativePath), "utf8");
const exists = (relativePath: string) => existsSync(join(root, relativePath));

const packageJson = () => JSON.parse(read("package.json")) as {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

/** The component folders under `components/`, which is where the shell's UI lives. */
function componentFolders() {
  return readdirSync(join(root, "components")).filter((entry) =>
    statSync(join(root, "components", entry)).isDirectory(),
  );
}

test("TEST-1.TC8 · Storybook is configured and every component owns a folder with tests", async ({
  page,
}) => {
  // 1. Storybook is actually set up, not merely listed as a dependency.
  expect(exists(".storybook/main.ts"), ".storybook/main.ts is missing").toBe(true);
  expect(exists(".storybook/preview.ts"), ".storybook/preview.ts is missing").toBe(true);

  const { devDependencies, scripts } = packageJson();

  expect(devDependencies).toHaveProperty("storybook");
  expect(devDependencies).toHaveProperty("@storybook/nextjs-vite");
  expect(scripts.storybook, "no storybook script").toBeTruthy();
  expect(scripts["build-storybook"], "no build-storybook script").toBeTruthy();

  const main = read(".storybook/main.ts");
  expect(main, "main.ts does not declare a framework").toContain("@storybook/nextjs-vite");
  // The stories glob has to reach the component folders, or the stories are orphans.
  expect(main).toMatch(/stories:\s*\[[^\]]*components/);

  // 2. Nothing is left loose directly under `components/`: a stray `foo.tsx` there is a
  //    component without a folder, which is exactly what this criterion forbids.
  const loose = readdirSync(join(root, "components")).filter(
    (entry) => !statSync(join(root, "components", entry)).isDirectory(),
  );
  expect(loose, `components/ has files outside a component folder: ${loose.join(", ")}`).toEqual(
    [],
  );

  const folders = componentFolders();
  expect(folders.length, "no component folders found").toBeGreaterThanOrEqual(2);

  // 3. Every folder carries its implementation, its stories and its tests.
  for (const folder of folders) {
    const implementation = `components/${folder}/${folder}.tsx`;
    const stories = `components/${folder}/${folder}.stories.tsx`;
    const unit = `components/${folder}/${folder}.test.tsx`;

    expect(exists(implementation), `${implementation} is missing`).toBe(true);
    expect(exists(stories), `${stories} is missing`).toBe(true);
    expect(exists(unit), `${unit} is missing`).toBe(true);
    expect(exists(`components/${folder}/index.ts`), `${folder} has no barrel`).toBe(true);

    // A stories file that renders nothing, or a test file that asserts nothing, would
    // satisfy the file names above while proving nothing at all.
    const storiesSource = read(stories);
    expect(storiesSource, `${stories} has no default export`).toMatch(/export default/);
    expect(storiesSource, `${stories} declares no story`).toMatch(/export const \w+/);

    const testSource = read(unit);
    expect(testSource, `${unit} contains no assertion`).toContain("expect(");
    expect(testSource, `${unit} renders nothing`).toContain("render(");
  }

  // 4. Those components are the ones the app actually ships, not shelfware beside it.
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeAttached();
  await expect(page.getByRole("banner")).toBeVisible();
});

test("TEST-1.TC11 · the project structure and toolchain infrastructure hold together", async ({
  page,
}) => {
  // 1. Each tool is present *and* configured, since a dependency nothing runs is not
  //    infrastructure.
  const configs = [
    "package.json",
    "tsconfig.json",
    "next.config.ts",
    "postcss.config.mjs",
    "eslint.config.mjs",
    "playwright.config.ts",
    "vitest.config.ts",
    ".prettierrc.json",
    ".gitignore",
  ];

  for (const config of configs) {
    expect(exists(config), `${config} is missing`).toBe(true);
  }

  // 2. App Router layout, with a root layout and a page per route.
  expect(exists("app/layout.tsx"), "no root layout").toBe(true);
  expect(exists("app/page.tsx"), "no home page").toBe(true);

  const routeFolders = readdirSync(join(root, "app")).filter((entry) =>
    statSync(join(root, "app", entry)).isDirectory(),
  );
  for (const folder of routeFolders) {
    expect(exists(`app/${folder}/page.tsx`), `app/${folder} has no page.tsx`).toBe(true);
  }

  // 3. TypeScript is strict and the import alias is real.
  const tsconfig = JSON.parse(read("tsconfig.json")) as {
    compilerOptions: { strict?: boolean; paths?: Record<string, string[]> };
  };
  expect(tsconfig.compilerOptions.strict, "TypeScript is not strict").toBe(true);
  expect(tsconfig.compilerOptions.paths, "no @/* path alias").toHaveProperty("@/*");

  // 4. The two test suites stay in their own lanes: Playwright drives a browser and
  //    Vitest does not, so collecting one with the other only produces noise.
  const vitestConfig = read("vitest.config.ts");
  expect(vitestConfig, "Vitest does not exclude the Playwright specs").toContain("e2e/**");
  expect(vitestConfig).toContain("jsdom");

  const playwrightConfig = read("playwright.config.ts");
  expect(playwrightConfig, "Playwright does not scope itself to e2e/").toMatch(
    /testDir:\s*["'`]\.\/e2e["'`]/,
  );

  // 5. Build output and dependencies stay out of version control.
  const gitignore = read(".gitignore");
  for (const ignored of ["node_modules", ".next", "test-results", "playwright-report"]) {
    expect(gitignore, `.gitignore does not ignore ${ignored}`).toContain(ignored);
  }

  // 6. Every script the pipeline depends on exists.
  const { scripts } = packageJson();
  for (const script of ["build", "start", "lint", "typecheck", "test", "test:e2e"]) {
    expect(scripts[script], `no ${script} script`).toBeTruthy();
  }

  // 7. And the infrastructure actually serves every route, which is the point of it.
  for (const route of ["/", "/about", "/settings"]) {
    const response = await page.goto(route);
    expect(response?.status(), `${route} did not return 200`).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});
