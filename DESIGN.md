# DONINK design

Taken from the implemented source. Tokens and all styles are in `src/styles/site.css`.

## Overview

The site is for people trading on Ink, nominators and charities, most of whom need to judge quickly
whether money really reaches a clinic. It is calm and dark, with one warm element: a resting fox in a
lit den, with the fee stream running in to it. That drawing is the only illustration. Everything
around it is flat type, hairline rules and plain numbers.

System-wide rules: one filled action per view, facts shown as label and value rows, and space rather
than boxes between groups. The two-column hero belongs to the home page only.

## Colors

Primitives are named by hue and used only by role tokens, except in the fox art. Notation is hex.

| Role token | Value | Use |
| --- | --- | --- |
| `--bg-page` | `#090714` | Page |
| `--bg-surface` | `#130e26` | Notice, footer, fee panel, inputs, sheet |
| `--bg-control`, `--bg-control-hover` | `#1b1435`, `#261c49` | Buttons, wallet rows, selected choices |
| `--border-subtle` | `#2e2552` | Rules between rows |
| `--border-control` | `#6f659b` | Edges of inputs and buttons |
| `--text-primary`, `--text-secondary` | `#f4f1ff`, `#b9b1d6` | Text |
| `--text-placeholder` | `#8f86b4` | Placeholders |
| `--text-link`, `--text-link-hover` | `#a78bfa`, `#c9b8ff` | Links and selected edges |
| `--action-bg`, `-hover`, `-active` | `#7132f5`, `#6225e0`, `#5419c8` | The one filled action |
| `--share-charity` | `#22d3ee` | The charity's share, done states, current page underline, step numbers |
| `--share-banana`, `--share-hookit` | `#7132f5`, `#6f659b` | The other two fee shares |
| `--text-error` | `#ff9db0` | Errors, always with text |
| `--text-sample` | `#f7b267` | Sample data labels only |
| `--focus` | `#f4f1ff` | Focus ring |

Fee colors always sit beside a written name and percentage. Contrast ratios are in
`docs/VALIDATION.md`. There is no light theme.

## Typography

- `--font-display`: Bricolage Grotesque variable, for h1, h2, the wordmark, step numbers and totals.
- `--font-body`: Figtree variable, for everything else.
- `--font-code`: the system monospace, for addresses and contract names.

Both fonts are Latin woff2 files from `@fontsource-variable`, bundled into `dist/assets`.

| Token | Size | Use |
| --- | --- | --- |
| `--text-3xl` | 40 to 72px fluid | Home h1 |
| `--text-2xl` | 28 to 40px fluid | Home h2, tool page h1, step numbers |
| `--text-xl` | 22px | Tool page h2, wordmark, fee percentages |
| `--text-lg` | 19px | h3, lede |
| `--text-md` | 16px | Body, inputs, buttons |
| `--text-sm` | 14px | Hints, notes, notice, footer |

Weights are 400, 600 and 700. Line height is 1.1 for h1 and h2, 1.3 for h3 and 1.55 for body. h1
tracks at -0.03em and h2 at -0.02em. Headings balance; paragraphs cap at 68ch. Changing numbers use
`.num` for tabular figures.

## Layout

`.wrap` centers content at 75rem with a fluid 16 to 40px gutter and safe-area insets. Spacing uses
`--space-1` to `--space-12`, and `--space-section` (64 to 120px) between sections.

| Width | Change |
| --- | --- |
| up to 23rem | Compact header controls so the header stays on one row |
| up to 26rem | `.facts` rows stack label over value |
| up to 34rem | Hero buttons go full width |
| up to 40rem | The connect sheet docks to the bottom |
| from 34rem | `.pair` fields sit side by side |
| from 52rem | `.path` and `.totals` become three columns; the ledger becomes a table |
| from 56rem | Navigation shows inline, before Connect, instead of below the menu button |
| from 60rem | Hero, `.campaign`, `.token` and `.columns` become two columns |

`Layout.tsx` repeats the 56rem breakpoint to place the navigation in the DOM where it appears on
screen, so the Tab order matches: Menu, then the links it opened. Change both together.

Below 52rem each ledger row is a labelled list. The markup keeps explicit table roles so the
semantics survive. `.columns` tracks can shrink below their content, and saved names wrap at any
character, so a long unbroken name never widens the page. On tall desktop screens the draft preview is sticky until a draft is saved.

## Elevation & Depth

Flat. There are no shadows. `--bg-surface` over `--bg-page` is the only tonal step for content. The
connect sheet is a native modal `<dialog>` over a 75% dark backdrop.

## Shapes

Controls use `--radius-control` (12px), small buttons 8px, panels `--radius-panel` (24px), the sheet
20px. Token logos are circles. A 3px start border marks the campaign status and the sample notice.

## Components

| Component | Source | Notes |
| --- | --- | --- |
| Page shell | `mount()` in `src/components/Layout.tsx` | Skip link, header, tax notice, main, footer. Every page uses it |
| Buttons | `.btn`, `.btn-primary`, `.btn-large`, `.btn-small` | Hover, active (0.96 scale), focus, disabled (dashed). Touch height 44px, small 36px |
| Connect | `ConnectControl`, `NetworkActions`, `useWallet` in `src/components/Wallet.tsx` | Connect, wrong network, connected, pending and rejected states. One shared state, so a request started in the header is reported in the sheet |
| Wallet panel | `WalletPanel` in `src/pages/launch.tsx` | Only shown once a wallet is connected. Signed out, the header holds the one Connect button |
| Field | `Field` in `src/components/ui.tsx` | Label, hint, control and error joined by id. Errors get a 2px edge and text |
| Form outcome | `focusInView` in `src/components/ui.tsx` | Focuses the first invalid control or the success heading, then centers it if it is off screen |
| Choice | `.choice` | Whole-row radio or checkbox label |
| Fee split | `src/components/FeeSplit.tsx` | Always visible. `locked` adds the immutable wording |
| Simulator | `src/components/Simulator.tsx` | BigInt math from `src/lib/fees.ts`. Reads the visitor's decimal separator, prints amounts as 1,234.5, and refuses text that could mean two amounts |
| Facts | `dl.facts` | Label and value rows |
| Steps | `ol.path` | A numbered process with a real order |
| Ledger | `Row` in `src/pages/impact.tsx`, `.ledger` | Table on wide screens, labelled rows on narrow ones |
| External link | `Out` in `src/components/ui.tsx` | New tab, icon and screen reader note |
| Fox, mark | `src/components/FoxScene.tsx` | Decorative art and the logo |
| Icons | `src/components/Icons.tsx` | One outline set, 2px stroke, always beside text or a label |

Focus is a 2px `--focus` ring at 2px offset. Transitions name their properties and last 150ms.
Movement and smooth scrolling run only when reduced motion is not requested.

## Do's and Don'ts

- Do keep the tax notice, the fee breakdown and the footer text visible on every page that has them.
- Do say what is not deployed. Show zero only when zero is the known value.
- Do label sample data on every number, and keep it off by default.
- Do use wildlife and care imagery only.
- Don't add a second filled button to a view, a shadow, or a card inside a card.
- Don't use cyan or amber for decoration: cyan is the charity's share, amber is sample data.
- Don't shorten a contract address without showing the full one nearby.
- Don't suggest that a charity endorsed anything without a signed agreement.

To add a page: create `name/index.html` from an existing one with `data-root="../"`, add
`src/pages/name.tsx` that ends in `mount("name", …)`, add the page to `src/lib/paths.ts`, `NAV` in
`Layout.tsx` and `vite.config.ts`, then start with `.wrap.page` and `.page-head`.
