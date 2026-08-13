import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

const read = (relativePath: string) => readFileSync(join(root, relativePath), "utf8");

const pkg = JSON.parse(read("package.json")) as {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

/**
 * A dependency proves nothing on its own: it has to be configured, and something has to
 * run it. Each entry pairs the package with the file that switches it on.
 */
const toolchain: { package: string; config: string }[] = [
  { package: "typescript", config: "tsconfig.json" },
  { package: "eslint", config: "eslint.config.mjs" },
  { package: "eslint-config-next", config: "eslint.config.mjs" },
  { package: "prettier", config: ".prettierrc.json" },
  { package: "tailwindcss", config: "postcss.config.mjs" },
  { package: "@tailwindcss/postcss", config: "postcss.config.mjs" },
  { package: "@playwright/test", config: "playwright.config.ts" },
  { package: "vitest", config: "vitest.config.ts" },
  { package: "storybook", config: ".storybook/main.ts" },
  { package: "@storybook/nextjs-vite", config: ".storybook/main.ts" },
];

describe("toolchain", () => {
  it("TEST-1.TC10 · ships Next.js and React as runtime dependencies", () => {
    for (const dependency of ["next", "react", "react-dom"]) {
      expect(pkg.dependencies, `${dependency} is not a dependency`).toHaveProperty(dependency);
    }

    // The App Router requires Next 13+; the shell is written against 15.
    expect(pkg.dependencies.next).toMatch(/\^?1[5-9]\./);
  });

  it("TEST-1.TC10 · installs each tool and configures it", () => {
    for (const { package: name, config } of toolchain) {
      expect(pkg.devDependencies, `${name} is not a devDependency`).toHaveProperty(name);
      expect(existsSync(join(root, config)), `${name} has no config at ${config}`).toBe(true);
    }
  });

  it("TEST-1.TC10 · types the toolchain rather than leaving it implicit", () => {
    for (const types of ["@types/node", "@types/react", "@types/react-dom"]) {
      expect(pkg.devDependencies, `${types} is missing`).toHaveProperty(types);
    }
  });

  it("TEST-1.TC10 · installs a unit testing stack that can render components", () => {
    for (const name of [
      "jsdom",
      "@testing-library/react",
      "@testing-library/dom",
      "@testing-library/jest-dom",
      "@testing-library/user-event",
      "@vitejs/plugin-react",
    ]) {
      expect(pkg.devDependencies, `${name} is missing`).toHaveProperty(name);
    }

    const config = read("vitest.config.ts");
    expect(config, "Vitest does not use a DOM environment").toContain("jsdom");
    expect(config, "Vitest loads no setup file").toContain("setupFiles");
  });

  it("TEST-1.TC10 · keeps ESLint and Prettier from fighting over formatting", () => {
    expect(pkg.devDependencies).toHaveProperty("eslint-config-prettier");
    expect(pkg.devDependencies).toHaveProperty("eslint-plugin-storybook");

    const config = read("eslint.config.mjs");
    expect(config, "eslint-config-prettier is not applied").toContain("eslint-config-prettier");
    expect(config, "the Storybook rules are not applied").toContain("eslint-plugin-storybook");
  });

  it("TEST-1.TC10 · exposes a script for every stage of the pipeline", () => {
    const expected: Record<string, RegExp> = {
      dev: /next dev/,
      build: /next build/,
      start: /next start/,
      lint: /eslint/,
      typecheck: /tsc --noEmit/,
      format: /prettier/,
      test: /vitest/,
      "test:e2e": /playwright test/,
      storybook: /storybook dev/,
      "build-storybook": /storybook build/,
    };

    for (const [script, command] of Object.entries(expected)) {
      expect(pkg.scripts[script], `no ${script} script`).toBeTruthy();
      expect(pkg.scripts[script], `${script} does not run the expected tool`).toMatch(command);
    }
  });

  it("TEST-1.TC10 · pins every dependency to a resolvable range", () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies };

    expect(Object.keys(all).length).toBeGreaterThanOrEqual(20);

    for (const [name, range] of Object.entries(all)) {
      // `latest` and `*` make a build depend on the day it ran.
      expect(range, `${name} is not pinned: ${range}`).toMatch(/^[\^~]?\d+\.\d+\.\d+/);
    }
  });
});
