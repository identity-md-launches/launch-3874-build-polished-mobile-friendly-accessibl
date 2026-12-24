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
| `npm test` | 10 of 10 pass |
| `npm run test:browser`, Chromium, Ink RPC mocked | 25 of 25 pass |
| `BROWSER=webkit npm run test:browser`, Ink RPC mocked | 25 of 25 pass |
| `LIVE_RPC=1 npm run test:browser`, Chromium | 25 of 25 pass; name, symbol and supply came from the real contract |
| `npm ci && npm run build` in an empty copy | Pass; output identical to the committed `dist/` |
| taste@1 probe on the home page | 15 of 16; `casing` fails by request |
| taste@1 probe on submit, launch, impact | 16 of 16, 15 of 16, 16 of 16 |

The browser checks ran in Chromium 161 and WebKit 27.2 through Playwright 1.66.1 and cover:

- the tax notice on the first screen, the footer text, one h1, a one-row header and no horizontal
  scroll at 320, 390, 768, 900 and 1440px, on every page
- both hero actions on the first screen at 390 x 844
- keyboard use of the menu, the skip link and a visible ring at every focus stop
- form errors, the focused error and confirmation being on screen on a phone, EIN and `.org` rules, saving, download, reload, delete, undo
- X profile links accepted; list, post and app links refused
- 90-character unbroken names at 320px on both forms
- two tabs saving, deleting and undoing without losing each other's entries
- exact fee amounts for ETH and USDG, bad input, and comma decimals in a French browser
- draft saving with a logo, and the launch button staying disabled
- connecting through EIP-6963, switching, adding Ink when unknown, leaving Ink, rejecting, disconnecting,
  and a switch started in the header that is pending, cancelled and retried in the sheet
- a failed RPC read and its retry; ledger zeros; the sample data switch and its reset on reload
- no page errors, console errors or missing files

Wallet flows used a simulated EIP-1193 provider, not real extensions.

### Probe failures kept

- Home, `casing`: "BUILT ON INK L2 - LAUNCHING ON HOOKIT" and the campaign badge are capitals because
  the brief gives that exact text.
- Launch, `copy-budget`: 78 words of prose on the first phone screen against a bar of 60. The tax
  notice, lede, charity status and no-endorsement line account for most of it, and all are needed.

## Better Interface review

| Domain | Status | Evidence |
| --- | --- | --- |
| Accessibility | Checked | Keyboard walk, focus rings, names by role, labels, live regions, native dialog focus return, reduced-motion guards |
| Layout | Checked | Screenshots viewed at 320, 390 and 1440 in the first round, and the changed 320 and 390 screens again; overflow measured at five widths |
| Writing | Checked | Every label and error read against its action |
| Typography | Checked | Six sizes, three weights, three families measured by the probe |
| Colors | Checked | Ratios below, computed from tokens; the probe measured rendered text on all four pages |
| UI | Checked | Rest, focus, disabled, selected, error, pending and empty states |

Contrast from token pairs: primary text on page 17.94, secondary text on page 9.81 and on surface 9.23,
link on page 7.33, white on the action color 6.04, error on page 10.17, sample label on page 10.95,
placeholder on input 5.58, control border on page 3.81 and on surface 3.59.

### First round findings, all fixed and rechecked

Line numbers are those of the first round.

| Severity | Where | Finding | Fix |
| --- | --- | --- | --- |
| High | `src/components/Wallet.tsx:39` | The connect sheet stayed open after connecting, because the effect that closed it unmounted first | Moved the effect to the sheet's host |
| Medium | `src/styles/site.css:163` | At 320px the header wrapped to two rows | Compact controls below 23rem |
| Medium | `src/styles/site.css:197` | The fee panel stretched, leaving a large empty area | Panel sizes to its content; the launch checklist moved under it |
| Medium | `src/pages/launch.tsx:22` | Tool pages opened with too much prose | Shortened the wallet, charity and lede copy |
| Low | `src/pages/home.tsx:19` | The headline broke as "Trade on / Ink. Fund" | Each sentence stays together |
| Low | `src/pages/home.tsx:36` | The badge wrapped with a leading hyphen | Each segment wraps as a unit |
| Low | `src/styles/site.css:280` | Native radios looked gray-green on the dark surface | Styled from tokens, native in forced colors |

### Revision findings

An independent reviewer reported these. All ten were reproduced on the previous export, in Chromium and
WebKit, before anything was changed, then rechecked with the same steps on the new one.

| Severity | Where | Finding | Fix |
| --- | --- | --- | --- |
| High | `src/styles/site.css:248` | Long names widened a 320px page to 1,726px (submit) and 528px (launch) | Tracks can shrink and names wrap. Both pages stay at 320px |
| High | `src/lib/fees.ts` `parseAmount` | `2,5` was read as 25 | Exact three-digit grouping, the visitor's decimal separator, and a refusal when text could mean two amounts |
| High | `src/lib/storage.ts` `update` | A save in one tab erased another tab's | Each change is applied to the stored list under a Web Lock, and other tabs refresh |
| High | `src/components/ui.tsx` `focusInView` | Errors and the confirmation ended off screen in WebKit | Focus without scrolling, then scroll once layout is done. Field at y=329, heading at y=317 in both engines |
| Medium | `src/components/Layout.tsx` | Tab skipped the opened menu | On narrow screens the links follow the Menu button in the DOM |
| Medium | `src/lib/validation.ts` `parseXHandle` | An X list link was saved as the handle `i` | Only a handle or a link with one non-reserved segment |
| Medium | `src/components/Wallet.tsx` `useWalletState` | The sheet did not show a switch started in the header | One wallet state shared by every control |
| Medium | `src/pages/home.tsx:20` | Planned routing was described as active | Launch condition added in the lede, both descriptions and the share image |
| Medium | `src/pages/impact.tsx` | The escrow step contradicted itself about renamed accounts | Reworded |
| Medium | `src/pages/launch.tsx` `WalletPanel` | The optional wallet panel pushed the draft fields down | Hidden until connected. Token name moved from y=870 to y=697 at 390px |

One more defect turned up while testing the storage fix. When two WebKit tabs saved in the same instant,
2 of 30 rounds still lost an entry, because WebKit shows a write to other tabs slightly after the lock is
released. The lock is now held for 100 ms after a write: 90 of 90 WebKit rounds and 90 of 90 Chromium
rounds kept both. Over plain HTTP, where browsers have no Web Locks, that same-instant case remains possible.

## Not checked

- Safari itself. WebKit ran as Playwright's Linux build with phone emulation, not on an iPhone or a Mac.
- Firefox, physical phones, a screen reader session, native 200% zoom and forced-colors mode.
- Real MetaMask, Rabby, Ledger or Coinbase wallets, and the "Open in" links on a phone.
- Reads from a real vault, since none is deployed. That code ran only against a fake client.
- How link previews unfurl once hosted. `og:image` is relative until the address is known.

## Completion

Complete for the stated scope, with the limitations above.
