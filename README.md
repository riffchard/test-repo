# test-repo

A mobile-first Next.js application shell: a header, a primary navigation that collapses
behind a hamburger below Tailwind's `sm` breakpoint, and a content area.

## Structure

```
app/                     App Router routes and the root layout
components/<name>/       one folder per component: implementation, stories, tests, barrel
e2e/                     Playwright specs (browser, needs a running server)
tests/unit/              Vitest specs that cover the project rather than a component
.storybook/              Storybook configuration
```

## Scripts

| Script | Does |
| --- | --- |
| `npm run dev` | Next dev server |
| `npm run build` / `npm start` | production build and serve |
| `npm run lint` | ESLint (`next/core-web-vitals`, `next/typescript`, Storybook) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run format` / `npm run format:check` | Prettier |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run storybook` / `npm run build-storybook` | Storybook |

## Design

Flat: solid fills, borders for separation, no shadows and no gradients. The palette is
achromatic — every token in `app/globals.css` has equal red, green and blue channels.
