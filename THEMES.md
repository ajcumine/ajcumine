# Themes

## Current release

Side by side, Windows 98, Bauhaus, Cyberpunk, The Swap Sheet, Solarized and Synthwave share the Pages Router, static Markdown and walkthrough data. Side by side opens on a new visit. Its compact **Explore 7 themes** button stays visible while the picker is open. All seven themes are connected.

- `components/pair/registry.ts` resolves links, history and saved preferences before paint. Unknown or unavailable preferences fall back to Side by side without a storage write. The link parameters `?world=windows-98` and `?world=bauhaus` are temporary. The alias `windows98` also works.
- `PairApp`, `PairShell`, `Side`, `Desktop` and `Chooser` own the connected experience. Earlier layout components are inactive. The root styles and controls live in `public/pair`; fonts and icons load locally. See `/colophon` for credits.
- `components/edition/Edition.tsx` renders Bauhaus. The featured story uses `journey.ts`, while `writing.ts` handles the other stories and archive. All five articles share chapter navigation. The edition stylesheet and mark live in `public/pair`.
- `components/signal/Signal.tsx` renders Cut the signal in Cyberpunk. `cut.js` measures the two live layouts and animates a temporary inert copy at the router boundary. The persistent header, story links and archive all lead to real catalogue URLs. Test with `?world=cyberpunk`.
- Synthwave uses `synthwave`. The thirteen strings, octave, discovered notes, player and phrase live in `components/synth`. The tab remembers up to 256 notes in `synthwave.visit06.performance`. Leaving stops replay and sound. If session storage is blocked, the instrument retains the phrase in memory for this visit.
- Solarized uses `solarized-dark`. The workspace in `components/solar` reads the writing catalogue and shares the site reader. Drafts, successful plots, selection and pen positions are local to this browser. No source text executes as JavaScript.
- The Swap Sheet uses the stable `geocities` slug. `components/swap` owns the press, ink and layout. The two stamps are optional. Every published entry can be read without collecting or adding art. PokElm also renders the Learning Elm source inline with prefixed headings. This text travels with the visit when switching themes. Ink is per tab and independent of the theme preference and walkthrough data.
- The homepages use the published writing catalogue in `data/site.ts`. Side by side lists older posts under the covers, Explorer shows all posts as documents, and Bauhaus offers dated links and the archive. The Side by side Writing and Projects lists share `ContentIndex`.
- `visit.ts` manages preferences and browser entries. A committed change adds one history step. `position.ts` tracks the visible passage in the page or WordPad. System motion reduction takes precedence over site preferences.
- `data/site.ts` lists all published destinations. `components/Markdown` and `components/pair/Article.tsx` render the authored documents with anchors and reading positions.
- `lib/walkthrough.ts` maps the old positional keys to stable instruction IDs. Keep `data/legacy-walkthrough-progress.json` fixed. Guide saves keep a positional copy for the previous deployment. Only saves marked as mirrored follow subsequent edits in the old build. Each game owns its own checkmarks and reset state.

## Catalogue and walkthroughs · local milestone 4 proposal

- The paired collection rows in Side by side cover Writing, Projects, Work, Life and Walkthroughs. Work uses yellow and personal collections use blue. The life index draws from both the walkthrough and project lists. Bauhaus adds a projects, walkthroughs and site directory beneath the writing list. Bug process and PokElm are featured shortcuts, distinct from the collection links.
- The five indexes, colophon and missing page in WordPad use its document font and point-based title hierarchy. The print-only desktop index uses the same three lists as the site. The article layout retains its own controls.
- Each guide has the authored title, progress, a jump menu, Find & filter, Guide notes, reset confirmation and Undo. Jump focuses the destination summary. The next checkbox follows in full keyboard navigation. Guide controls returns to the menu. Each world provides a route back to Walkthroughs. The notes explain saved progress. A zero-result message distinguishes reference notes from checklist items.
- OverflowRegion wraps Markdown code, article tables and walkthrough tables. Each wide region shows directional guidance and a named keyboard stop. Table cells reflow before horizontal scrolling is needed. Never let a late cue change the vertical reading anchor.
- Shared document styles are in `public/pair/catalogue.css`. Test both guides at 320px, with large text, keyboard, touch, reduced motion, interrupted switching and browser history. Check the two scrolling surfaces separately. The earlier implementation notes below are historical.

## History before the two-theme release

The earlier implementation notes below describe the former site.

# Theme Behavior Manifest

This document maps where each theme's visual behavior is defined after the ADR-0001 refactor.

## Architecture Overview

Themes are implemented using a **Hybrid: Layout Shells + Per-Component Variants** approach:

1. **Theme tokens remain pure data** — colors, fonts, border styles, radii in `styles/themes/*.ts`
2. **Per-component `.variants.ts` files** — CSS-only theme differences extracted into `Record<ThemeSlug, css>` mappings
3. **Theme Layout Shells** (`components/layouts/*.tsx`) — React-level structure per theme, routed by the `ThemeSlug` switch in `components/Page/index.tsx`
4. **Theme components** (`components/themes/<slug>/`) — stateful, theme-specific components (boot sequences, clocks, scenes) mounted by a shell
5. **`ThemeSlug` is a TypeScript union** — exhaustive switches with `assertNever()`
6. **Global CSS variants** — centralized in `styles/globalVariants.ts` for body::after overlays, cursors, selection colors, and keyframes

Every animated behavior must respect `prefers-reduced-motion`: CSS via media query, JS via `hooks/useReducedMotion.ts`.

Cross-cutting notes:

- **Theme picker chrome is per-theme**: `switcherTriggerVariants` + `switcherDropdownVariants` in `components/ThemeSwitcher/variants.ts`. Windows 98 has no NavBar, so its picker is the **Theme Properties window** (tray icon + Start menu entry).
- **Walkthroughs discoverability**: the footer's gamepad link is a low-opacity ghost (`opacity: 0.15`, full on hover/focus) in every theme with a footer; in Windows 98 it's a desktop shortcut + Start menu entry instead.
- **Selector hygiene in nav variants**: only target the routes list via `> ul` / `> ul > li` — a bare `ul`/`li` selector also matches the ThemeSwitcher dropdown and breaks it.

---

## Solarized Dark — "The IDE"

**Default theme. The site reads as a calibrated code editor.**

| Component          | File                                            | Behavior                                                              |
| ------------------ | ----------------------------------------------- | --------------------------------------------------------------------- |
| **NavBar**         | `components/NavBar/variants.ts`                 | Editor tab strip: darker chrome, full-height tabs, active = open file |
| **Footer**         | `components/Footer/variants.ts`                 | Status bar: branch, encoding, `Ln 1, Col 1`, font                     |
| **ProseContainer** | `components/ProseContainer/variants.ts`         | Line-number gutter (block-level) + current-line hover highlight       |
| **Markdown**       | `components/Markdown/variants.ts`               | Cyan quote bar, yellow `::marker` list bullets, cyan inline code, accent-ruled tables |
| **Layout shell**   | `components/layouts/SolarizedLayout.tsx`        | Mounts the minimap                                                    |
| **ScrollMinimap**  | `components/themes/solarized/ScrollMinimap.tsx` | Right-edge scroll rail (rAF-throttled scroll listener)                |
| **ThemeSwitcher**  | `components/ThemeSwitcher/variants.ts`          | Status-chip trigger, quick-open dropdown                              |
| **Global**         | `styles/globalVariants.ts`                      | —                                                                     |

---

## Cyberpunk — "The Terminal Session"

**The site behaves like a live hacking terminal.**

| Component            | File                                               | Behavior                                                           |
| -------------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| **Layout shell**     | `components/layouts/CyberpunkLayout.tsx`           | Mounts boot, glitch controller, status line; typewriter title      |
| **BootSequence**     | `components/themes/cyberpunk/BootSequence.tsx`     | Typed boot overlay on theme entry; once per session, skippable     |
| **GlitchController** | `components/themes/cyberpunk/GlitchController.tsx` | Random full-page RGB-split flicker (15–30s), CSS in globalVariants |
| **TypewriterText**   | `components/themes/cyberpunk/TypewriterText.tsx`   | Page title types itself with a block cursor                        |
| **StatusLine**       | `components/themes/cyberpunk/StatusLine.tsx`       | Fixed terminal status bar: uptime + packets tickers                |
| **NavBar**           | `components/NavBar/variants.ts`                    | `andy@ajcumine:~$` prompt, `>` commands, blinking cursor           |
| **Footer**           | `components/Footer/variants.ts`                    | `SYS.OK` badge                                                     |
| **ThemeSwitcher**    | `components/ThemeSwitcher/variants.ts`             | `>` trigger with glow border; black dropdown with green glow       |
| **Page**             | `components/Page/variants.ts`                      | Scanlines + room for the fixed status line                         |
| **ContentCard**      | `components/ContentCard/variants.ts`               | Terminal window header via `attr(data-term-title)`                 |
| **Typography**       | `components/Typography/variants.ts`                | Glitch text-shadow                                                 |
| **TitleDecorator**   | `components/TitleDecorator/variants.ts`            | Blinking cursor block (`▮`)                                        |
| **Markdown**         | `components/Markdown/variants.ts`                  | Green-tinted quote panel, glowing code block borders, green inline code, glowing green-header tables |
| **Global**           | `styles/globalVariants.ts`                         | Crosshair cursor, scanline overlay, `cp-glitch-active` class       |

---

## Windows 98 — "The Desktop OS"

**The site IS a desktop: page content lives in a draggable window.**

| Component           | File                                          | Behavior                                                                        |
| ------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| **Layout shell**    | `components/layouts/Win98Layout.tsx`          | Replaces NavBar+Footer; owns window + theme-window state; Walkthroughs shortcut |
| **DraggableWindow** | `components/themes/win98/DraggableWindow.tsx` | Pointer-drag title bar, minimize/maximize, keyboard nudging (arrows)            |
| **Taskbar**         | `components/themes/win98/Taskbar.tsx`         | Start menu (pages + Theme Properties), task button, tray palette, live clock    |
| **ThemeWindow**     | `components/themes/win98/ThemeWindow.tsx`     | "Theme Properties" picker window (swatch + name rows)                           |
| **Chrome**          | `components/themes/win98/chrome.ts`           | Shared bevels + title-bar styles                                                |
| **ContentCard**     | `components/ContentCard/variants.ts`          | Window chrome with title bar, beveled borders                                   |
| **TitleDecorator**  | `components/TitleDecorator/variants.ts`       | Inset line (gray top, white bottom)                                             |
| **Markdown**        | `components/Markdown/variants.ts`             | Sunken-bevel quote panel + code blocks, square bullets, Courier New inline code, sunken white tables, native checkboxes |
| **Global**          | `styles/globalVariants.ts`                    | No font smoothing, selection colors                                             |
| **Mascot**          | `components/Clippy.tsx`                       | Enabled via `hasMascot: true`; enlarged, draggable (click vs drag)              |

---

## GeoCities — "The Chaotic Homepage"

**Maximalist 1997 personal homepage energy.**

| Component         | File                                         | Behavior                                                  |
| ----------------- | -------------------------------------------- | --------------------------------------------------------- |
| **Layout shell**  | `components/layouts/GeocitiesLayout.tsx`     | Marquee top, content panel, webring + hit counter, badges |
| **Marquee**       | `components/themes/geocities/Marquee.tsx`    | Seamless scrolling welcome banner                         |
| **HitCounter**    | `components/themes/geocities/HitCounter.tsx` | _Real_ localStorage-incremented odometer counter          |
| **WebringBar**    | `components/themes/geocities/WebringBar.tsx` | Decorative webring (links intentionally dead)             |
| **Badges**        | `components/themes/geocities/Badges.tsx`     | Wobbling UNDER CONSTRUCTION sticker                       |
| **NavBar**        | `components/NavBar/variants.ts`              | 88x31-style buttons, each a clashing gradient             |
| **ThemeSwitcher** | `components/ThemeSwitcher/variants.ts`       | Comic Sans gradient trigger, ridge-bordered navy dropdown |
| **Footer**        | `components/Footer/variants.ts`              | "Best viewed in Netscape" banner                          |
| **Page**          | `components/Page/variants.ts`                | Tiled SVG star-field background                           |
| **CardGrid**      | `components/CardGrid/variants.ts`            | Wobbling `NEW!` sticker on the first card                 |
| **ContentCard**   | `components/ContentCard/variants.ts`         | Ridge borders                                             |
| **Typography**    | `components/Typography/variants.ts`          | Centered headings, magenta shadow                         |
| **Markdown**      | `components/Markdown/variants.ts`            | Double-magenta quote frame, magenta markers, yellow inline code, ridge-frame tables with dashed rules |
| **Global**        | `styles/globalVariants.ts`                   | Sparkle cursor, rainbow/blink keyframes, `badge-wobble`   |

---

## Bauhaus — "The Poster"

**The page is composed as a Moholy-Nagy/Bayer poster.**

| Component         | File                                   | Behavior                                                                                 |
| ----------------- | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Layout shell**  | `components/layouts/BauhausLayout.tsx` | Vertical rotated masthead title; circle/triangle/bar primitives                          |
| **NavBar**        | `components/NavBar/variants.ts`        | Shape glyph markers (● ■ ▲) in the primaries, uppercase Futura links, thick band borders |
| **Page**          | `components/Page/variants.ts`          | Single long diagonal rule                                                                |
| **CardGrid**      | `components/CardGrid/variants.ts`      | CSS-counter numerals bleeding off cards, asymmetric offsets                              |
| **ContentCard**   | `components/ContentCard/variants.ts`   | Thick black border, hard offset shadow                                                   |
| **Typography**    | `components/Typography/variants.ts`    | Heavy 900 weight                                                                         |
| **Markdown**      | `components/Markdown/variants.ts`      | Thick black quote bar + code block border, square bullets, bordered inline code, black-frame tables with uppercase headers |
| **ThemeSwitcher** | `components/ThemeSwitcher/variants.ts` | Thick black-bordered trigger + dropdown                                                  |
| **Global**        | `styles/globalVariants.ts`             | Disabled transitions (instant, mechanical)                                               |

---

## Futurism — "Speed Made Visible"

**Marinetti: motion lines, racing entrances, words in freedom.**

| Component          | File                                          | Behavior                                                                  |
| ------------------ | --------------------------------------------- | ------------------------------------------------------------------------- |
| **Layout shell**   | `components/layouts/FuturismLayout.tsx`       | Staggered racing entrances for content blocks                             |
| **FuturistHero**   | `components/themes/futurism/FuturistHero.tsx` | _Parole in libertà_ scattered hero (mounted by `InfoPanel`)               |
| **Page**           | `components/Page/variants.ts`                 | Two-velocity animated speed lines over diagonal texture                   |
| **Typography**     | `components/Typography/variants.ts`           | Per-level rotations/skews (`headingVariants` + `h2Variants`/`h3Variants`) |
| **CardGrid**       | `components/CardGrid/variants.ts`             | Escalating skew via `--card-skew` custom property                         |
| **ContentCard**    | `components/ContentCard/variants.ts`          | Consumes `--card-skew`; red left border                                   |
| **Markdown**       | `components/Markdown/variants.ts`             | `>>>` chevron dividers, italic quotes with red bar, red left-border code blocks + tables, dark inline code chips |
| **TitleDecorator** | `components/TitleDecorator/variants.ts`       | `///` italic marker                                                       |
| **NavBar**         | `components/NavBar/variants.ts`               | Uppercase italic Impact links, speed-streak shadow under the bar          |
| **ThemeSwitcher**  | `components/ThemeSwitcher/variants.ts`        | Skewed red-bordered trigger, skewed dropdown                              |
| **Global**         | `styles/globalVariants.ts`                    | Linear transitions only                                                   |

---

## Synthwave — "The Outrun Scene"

**The classic horizon: striped sun, perspective grid, chrome logos.**

| Component         | File                                          | Behavior                                                           |
| ----------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| **Layout shell**  | `components/layouts/SynthwaveLayout.tsx`      | Content floats above the fixed scene                               |
| **OutrunScene**   | `components/themes/synthwave/OutrunScene.tsx` | Fixed scene: stars, striped sun, animated perspective grid floor   |
| **VhsOverlay**    | `components/themes/synthwave/VhsOverlay.tsx`  | `PLAY ▶` badge with ticking counter + drifting tracking line       |
| **Typography**    | `components/Typography/variants.ts`           | Chrome gradient headings (`background-clip: text`)                 |
| **NavBar**        | `components/NavBar/variants.ts`               | Neon-tube flicker-on, staggered per link; neon underline on active |
| **ThemeSwitcher** | `components/ThemeSwitcher/variants.ts`        | Pink neon trigger + glowing dropdown                               |
| **Page**          | `components/Page/variants.ts`                 | Transparent — the scene provides the visuals                       |
| **ContentCard**   | `components/ContentCard/variants.ts`          | Pink border glow                                                   |
| **Markdown**      | `components/Markdown/variants.ts`             | Pink-tinted quote panel, neon-bordered code blocks, cyan inline code, neon pink-header tables |
| **Global**        | `styles/globalVariants.ts`                    | Subtle scanline overlay                                            |

---

## File Reference

### Theme Token Files

- `styles/themes/solarized-dark.ts` / `cyberpunk.ts` / `windows-98.ts` / `geocities.ts` / `bauhaus.ts` / `futurism.ts` / `synthwave.ts`

### Layout Shells

- `components/layouts/DefaultLayout.tsx` — shared chrome (`LayoutWrapper`, `ContentWrapper` also exported for shells)
- `components/layouts/SolarizedLayout.tsx`
- `components/layouts/CyberpunkLayout.tsx`
- `components/layouts/Win98Layout.tsx`
- `components/layouts/GeocitiesLayout.tsx`
- `components/layouts/BauhausLayout.tsx`
- `components/layouts/FuturismLayout.tsx`
- `components/layouts/SynthwaveLayout.tsx`

### Theme Components

- `components/themes/cyberpunk/` — `BootSequence`, `GlitchController`, `TypewriterText`, `StatusLine`
- `components/themes/synthwave/` — `OutrunScene`, `VhsOverlay`
- `components/themes/geocities/` — `Marquee`, `HitCounter`, `WebringBar`, `Badges`
- `components/themes/solarized/` — `ScrollMinimap`
- `components/themes/win98/` — `DraggableWindow`, `Taskbar`, `ThemeWindow`, `chrome`
- `components/themes/futurism/` — `FuturistHero`

### Component Variant Files

- `components/NavBar/variants.ts` — `navBarVariants`, `navLinkVariants`
- `components/Footer/variants.ts` — `footerVariants`
- `components/ContentCard/variants.ts` — `contentCardVariants`, `contentCardHoverVariants`
- `components/Page/variants.ts` — `pageBackgroundVariants`
- `components/Typography/variants.ts` — `headingVariants`, `h2Variants`, `h3Variants`, `bodyVariants`
- `components/TitleDecorator/variants.ts` — `titleDecoratorVariants`
- `components/ThemeSwitcher/variants.ts` — `switcherTriggerVariants`, `switcherDropdownVariants`, `switcherAnimations`
- `components/CardGrid/variants.ts` — `cardGridVariants`
- `components/ProseContainer/variants.ts` — `proseContainerVariants`
- `components/Markdown/variants.ts` — `horizontalRuleVariants`, `blockquoteVariants`, `listVariants`, `inlineCodeVariants`, `codeBlockVariants`, `tableVariants`, `taskListVariants`

### Global Files

- `components/ThemeGlobalStyles.tsx` — Global style component for theme-specific CSS
- `styles/ThemeContext.tsx` — React context for theme switching
- `styles/globalVariants.ts` — `globalVariants` (keyframes, cursors, overlays, glitch class)
- `styles/theme.types.ts` — `ThemeSlug` union, `ThemeMeta` interface
- `styles/utils.ts` — `assertNever()` helper
- `hooks/useReducedMotion.ts` — `prefers-reduced-motion` as `useSyncExternalStore` hook
