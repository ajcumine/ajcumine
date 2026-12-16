# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev       # Start dev server
pnpm build     # Production build
pnpm lint      # Run ESLint
pnpm format    # Run Prettier (auto-fix)
```

Run `pnpm test` for the catalogue, parser, navigation and progress tests. Also run `pnpm lint`, `pnpm exec tsc --noEmit`, then `pnpm build`. Against a separately running local production server, use `AUDIT_ORIGIN=http://127.0.0.1:3000 node scripts/audit-content.mjs` with the correct port.

## Architecture

Personal website built with **Next.js (Pages Router)**, **React 19**, **TypeScript**, and **styled-components**.

### Content pattern

Blog posts and project pages are stored as Markdown files in `public/docs/`. Pages use `getStaticProps` to read these files at build time and pass the content string to the `<Markdown>` component for rendering. To add a new post/project page:

1. Create a `.md` file in `public/docs/blog/` or `public/docs/projects/`
2. Create a corresponding page in `pages/blog/` or `pages/projects/` that reads the file via `getStaticProps`

3. Add the entry once to the appropriate list in `data/site.ts`. Include an ISO writing date and keep the writing list in newest-first order. A post can ship without art. Review its title, description, link and return from each theme's homepage and Writing index.
4. Walkthroughs use `pages/walkthroughs/[game].tsx`, `public/docs/walkthroughs/` and `walkthroughEntries`. A category and the instruction text determine each saved step ID. Never regenerate `data/legacy-walkthrough-progress.json`. Test changes against disposable progress fixtures.

### Active reading architecture

- `PairApp` and `PairShell` persist above Pages Router navigation. `Page` holds routed content. `components/pair/registry.ts` and the pre-paint script resolve a temporary world link, saved preference or Side by side. The active seven-theme behaviour is documented in [THEMES.md](THEMES.md). ADR-0001 describes the earlier architecture.
- Keep `components/pair/position.ts` and `visit.ts` in sync with document anchors, focused controls and history. The reading container is the page or WordPad’s nested pane. Keep focus on screen when filtering or changing section. Respect system and site motion reduction.
- The public styles in `public/pair/` are loaded through `_document.tsx`. The catalogue stylesheet follows each theme. Preserve the reviewed reading layouts and scope changes to the relevant page types.
- `components/Markdown` renders server-readable documents, tables, maths and code. Elm highlighting is optional. `OverflowRegion` keeps horizontal movement local. `WalkthroughChecklist` owns filtering and progress, with stable instruction IDs from `lib/walkthrough.ts`.

### Linting / formatting

- ESLint enforces: no `console`, `import/order` (grouped + alphabetized, React first), self-closing components, PascalCase JSX
- Prettier is integrated via `eslint-config-prettier` (no conflicts); run `pnpm format` to auto-fix
