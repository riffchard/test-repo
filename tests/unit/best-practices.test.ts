import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

const read = (relativePath: string) => readFileSync(join(root, relativePath), "utf8");

/** Every `.ts`/`.tsx` file the application itself ships, tests and stories aside. */
function sourceFiles(directory: string): string[] {
  const entries = readdirSync(join(root, directory));

  return entries.flatMap((entry) => {
    const relativePath = `${directory}/${entry}`;

    if (statSync(join(root, relativePath)).isDirectory()) return sourceFiles(relativePath);
    if (!/\.tsx?$/.test(entry)) return [];
    if (/\.(test|stories)\.tsx?$/.test(entry)) return [];

    return [relativePath];
  });
}

const files = [...sourceFiles("app"), ...sourceFiles("components")];

describe("best practice", () => {
  it("TEST-1.TC9 · has source files to check", () => {
    // Everything below iterates `files`; an empty list would pass all of it vacuously.
    expect(files.length).toBeGreaterThanOrEqual(6);
  });

  it("TEST-1.TC9 · compiles under strict TypeScript with a path alias", () => {
    const tsconfig = JSON.parse(read("tsconfig.json")) as {
      compilerOptions: { strict?: boolean; paths?: Record<string, string[]> };
    };

    expect(tsconfig.compilerOptions.strict).toBe(true);
    expect(tsconfig.compilerOptions.paths).toHaveProperty("@/*");
  });

  it("TEST-1.TC9 · uses no `any`", () => {
    for (const file of files) {
      expect(read(file), `${file} uses \`any\``).not.toMatch(/:\s*any\b|\bas\s+any\b/);
    }
  });

  it("TEST-1.TC9 · leaves no debug logging or raw HTML injection behind", () => {
    for (const file of files) {
      const source = read(file);

      expect(source, `${file} logs to the console`).not.toMatch(/console\.(log|debug)\(/);
      expect(source, `${file} injects raw HTML`).not.toContain("dangerouslySetInnerHTML");
    }
  });

  it("TEST-1.TC9 · marks exactly the components that need client-side React as client components", () => {
    for (const file of files) {
      const source = read(file);
      const isClientComponent = /^\s*["']use client["']/.test(source);
      const usesClientApi = /\buse(State|Effect|Ref|Context|Reducer)\(|\bon[A-Z]\w+=/.test(
        source,
      );

      if (usesClientApi) {
        expect(isClientComponent, `${file} uses client-side React without "use client"`).toBe(
          true,
        );
      } else {
        // The default is a server component, and opting out of it without needing to
        // ships JavaScript to the browser for nothing.
        expect(isClientComponent, `${file} is a client component but needs nothing from it`).toBe(
          false,
        );
      }
    }
  });

  it("TEST-1.TC9 · declares metadata and a mobile-first viewport in the root layout", () => {
    const layout = read("app/layout.tsx");

    expect(layout, "no metadata export").toMatch(/export const metadata/);
    // Without this the 390px criterion is meaningless: the page would be laid out at a
    // desktop width and scaled down, so nothing could overflow.
    expect(layout, "no viewport export").toMatch(/export const viewport/);
    expect(layout).toMatch(/width:\s*["']device-width["']/);
    expect(layout).toMatch(/initialScale:\s*1/);
    expect(layout, "no lang on <html>").toMatch(/<html[^>]*lang=/);
  });

  it("TEST-1.TC9 · does not fake the no-overflow criterion by hiding the scrollbar", () => {
    // Comments are stripped first: globals.css explains why it avoids this declaration,
    // and the explanation must not read as the declaration itself.
    const css = read("app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");

    // `overflow-x: hidden` clips a sideways-overflowing layout instead of fixing it,
    // turning the overflow assertion green while the page is still broken.
    expect(css, "globals.css suppresses horizontal overflow").not.toMatch(
      /overflow-x\s*:\s*hidden/,
    );
  });

  it("TEST-1.TC9 · labels the navigation landmark so it can be addressed by role", () => {
    const nav = read("components/primary-nav/primary-nav.tsx");

    expect(nav).toMatch(/aria-label="Primary"/);
    expect(nav, "the hamburger does not report its state").toMatch(/aria-expanded/);
    expect(nav, "the hamburger does not point at what it controls").toMatch(/aria-controls/);
  });

  it("TEST-1.TC9 · keeps one set of navigation link nodes rather than a mobile and a desktop copy", () => {
    const nav = read("components/primary-nav/primary-nav.tsx");

    // Two copies would put every link in the DOM twice, so a role-based query would
    // match two elements and the responsive tests would silently assert against
    // different nodes at each viewport.
    expect(nav.match(/<ul/g) ?? [], "the navigation renders more than one list").toHaveLength(
      1,
    );
    expect(nav.match(/<Link/g) ?? [], "the navigation renders more than one Link").toHaveLength(
      1,
    );
  });

  it("TEST-1.TC9 · exports a component as the default from every route", () => {
    const pages = files.filter((file) => /app\/.*page\.tsx$/.test(file));

    expect(pages.length, "no route pages found").toBeGreaterThanOrEqual(3);

    for (const page of pages) {
      expect(read(page), `${page} has no default export`).toMatch(/export default function/);
    }
  });

  it("TEST-1.TC9 · keeps every component in its own folder behind a barrel", () => {
    const components = readdirSync(join(root, "components"));

    for (const entry of components) {
      const isDirectory = statSync(join(root, "components", entry)).isDirectory();

      expect(isDirectory, `components/${entry} is not a component folder`).toBe(true);
      expect(
        existsSync(join(root, "components", entry, "index.ts")),
        `components/${entry} has no index.ts`,
      ).toBe(true);
    }
  });
});
