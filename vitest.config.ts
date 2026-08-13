import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Mirrors the `@/*` path alias in tsconfig.json.
    alias: { "@": __dirname },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // The e2e run is asked for a JUnit report on the command line; the unit run has no
    // such flag, so it emits one from here instead.
    reporters: ["default", "junit"],
    outputFile: { junit: "test-results/unit.junit.xml" },
    include: ["components/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"],
    // Playwright owns `e2e/`: its specs need a browser and a running server, so
    // collecting them here would only produce failures Vitest cannot fix.
    exclude: ["e2e/**", "node_modules/**", ".next/**"],
  },
});
