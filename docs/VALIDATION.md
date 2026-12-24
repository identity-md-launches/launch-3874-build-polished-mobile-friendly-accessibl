# Validation

Recorded 2026-12-24 by the worker that built the site, on the final source. This is the worker's own
report, not an independent audit.

## Scope and assumptions

All four pages of the production export in `dist/`, served at a subpath (`/ipfs/site/`).

- Each page is a real HTML file rather than a client route, so `/submit/` works without rewrites.
- The launch button is disabled with the exact label from the brief. Saving a draft is a separate,
  enabled "Save draft" button, and does not need a wallet.
- Nominations and drafts can be downloaded as JSON, because a site without a server cannot deliver them.
- "Direct Ink wallet" and "Official X profile" both require a `.org` website in the form.
- `DoninkCharityVault` view names are the worker's proposal. No deployed contract or specification was supplied.
- On phones there is no "Open in Rabby" link, because no documented one was found. The sheet tells
  Rabby and Ledger users to open the page in the app's own browser.

## Commands and results

| Command | Result |
| --- | --- |
| `npm run build` (runs `tsc --noEmit`, then `vite build`) | Pass |
| `npm test` | 9 of 9 pass |
| `npm run test:browser`, Ink RPC mocked | 19 of 19 pass |
| `LIVE_RPC=1 npm run test:browser` | 19 of 19 pass; name, symbol and supply came from the real contract |
| `npm ci && npm run build` in an empty copy | Pass; output identical to the committed `dist/` |
| taste@1 probe on the home page | 15 of 16; `casing` fails by request |
| taste@1 probe on submit, launch, impact | 16 of 16, 15 of 16, 16 of 16 |

The browser checks ran in Chromium through Playwright 1.66.1 and cover:

- the tax notice on the first screen, the footer text, one h1, a one-row header and no horizontal
  scroll at 320, 390, 768, 900 and 1440px, on every page
- both hero actions on the first screen at 390 x 844
- keyboard use of the menu, the skip link and a visible ring at every focus stop
- form errors, focus on the first error, EIN and `.org` rules, saving, download, reload, delete, undo
- exact fee amounts for ETH and USDG, and bad input
- draft saving with a logo, and the launch button staying disabled
- connecting through EIP-6963, switching, adding Ink when unknown, leaving Ink, rejecting, disconnecting
- a failed RPC read and its retry; ledger zeros; the sample data switch and its reset on reload
- no page errors, console errors or missing files

Wallet flows used a simulated EIP-1193 provider, not real extensions.

### Probe failures kept

- Home, `casing`: "BUILT ON INK L2 - LAUNCHING ON HOOKIT" and the campaign badge are capitals because
  the brief gives that exact text.
- Launch, `copy-budget`: 82 words of prose on the first phone screen against a bar of 60. The tax
  notice, wallet note, charity status and no-endorsement line account for most of it, and all are needed.

## Better Interface review

| Domain | Status | Evidence |
| --- | --- | --- |
| Accessibility | Checked | Keyboard walk, focus rings, names by role, labels, live regions, native dialog focus return, reduced-motion guards |
| Layout | Checked | Screenshots viewed at 320, 390 and 1440; overflow measured at five widths |
| Writing | Checked | Every label and error read against its action |
| Typography | Checked | Six sizes, three weights, three families measured by the probe |
| Colors | Checked | Ratios below, computed from tokens; the probe measured rendered text on all four pages |
| UI | Checked | Rest, focus, disabled, selected, error, pending and empty states |

Contrast from token pairs: primary text on page 17.94, secondary text on page 9.81 and on surface 9.23,
link on page 7.33, white on the action color 6.04, error on page 10.17, sample label on page 10.95,
placeholder on input 5.58, control border on page 3.81 and on surface 3.59.

### Findings, all fixed and rechecked

| Severity | Where | Finding | Fix |
| --- | --- | --- | --- |
| High | `src/components/Wallet.tsx:39` | The connect sheet stayed open after connecting, because the effect that closed it unmounted first | Moved the effect to the sheet's host |
| Medium | `src/styles/site.css:163` | At 320px the header wrapped to two rows | Compact controls below 23rem |
| Medium | `src/styles/site.css:197` | The fee panel stretched, leaving a large empty area | Panel sizes to its content; the launch checklist moved under it |
| Medium | `src/pages/launch.tsx:22` | Tool pages opened with too much prose | Shortened the wallet, charity and lede copy |
| Low | `src/pages/home.tsx:19` | The headline broke as "Trade on / Ink. Fund" | Each sentence stays together |
| Low | `src/pages/home.tsx:36` | The badge wrapped with a leading hyphen | Each segment wraps as a unit |
| Low | `src/styles/site.css:280` | Native radios looked gray-green on the dark surface | Styled from tokens, native in forced colors |

## Not checked

- WebKit and Safari: the WebKit browser could not start here because system libraries were missing.
- Firefox, physical phones, a screen reader session, native 200% zoom and forced-colors mode.
- Real MetaMask, Rabby, Ledger or Coinbase wallets, and the "Open in" links on a phone.
- Reads from a real vault, since none is deployed. That code ran only against a fake client.
- How link previews unfurl once hosted. `og:image` is relative until the address is known.

## Completion

Complete for the stated scope, with the limitations above.
