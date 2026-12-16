# Andy Cumine

A personal website with equal room for professional work and personal interests. New visits start in Side by side. Windows 98 opens documents in WordPad. Bauhaus presents the writing as a magazine with a chapter index. Cyberpunk pairs an illustrated city with a catalogue of writing and personal work. The Swap Sheet has two wooden stamps, a visitor slip and a complete post list. Solarized opens an editable drawing workspace with a searchable Explorer. Synthwave turns the road into a playable instrument above the writing and personal projects.

Built with Next.js Pages Router, React, TypeScript, styled-components, and local fonts/assets. All published articles, projects, and walkthroughs keep their existing URLs.

## Design and project history

The [private milestones repository](https://github.com/ajcumine/ajcumine-milestones) contains the production plan, design decisions, handovers, reviews, and release records for all seven themes.

## Development

Use the Node version in `.nvmrc` and the package-manager version in `package.json`.

```sh
pnpm install
pnpm dev
```

## Checks

```sh
pnpm test
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

With a server running on another port, validate published content with:

```sh
AUDIT_ORIGIN=http://localhost:3000 node scripts/audit-content.mjs
```

The audit checks every catalog route, server-rendered headings/code/content, internal links, heading IDs, and all 355 walkthrough controls.

## Production preview

```sh
pnpm build
pnpm start
```

No external service, API credential, or account is needed. Theme, display, and walkthrough preferences stay in the browser. See [THEMES.md](THEMES.md) for the active experience architecture and behavior.
