# DONINK

Static website for DONINK, BananaLabs' charity fundraiser platform on Ink L2 (chain 57073).

| Page | Path | What it does |
| --- | --- | --- |
| Home | `/` | Campaign #1 ($FINK, pre-launch), the 1.00% fee breakdown, live reads for the $DONINK token |
| Nominate a charity | `/submit/` | Validated nomination form, saved in the visitor's browser, plus the review queue |
| Launch studio | `/launch/` | Wallet connect, token draft, locked fee split, exact fee simulator. Launching is disabled |
| Impact ledger | `/impact/` | Totals and campaigns that start at zero, claim rules, labelled sample data switch |

Vite, React and TypeScript, with wagmi and viem for wallets and chain reads. There is no backend.

## Install, preview, rebuild

Needs Node 22.18 or newer.

```sh
npm ci              # install the locked dependencies
npm run dev         # develop with live reload
npm run build       # typecheck, then write the production export to dist/
npm run preview     # serve dist/ locally
npm test            # unit tests: fees, validation, config, ledger reads
```

`dist/` is committed and is what gets published. Rebuild it after any source change. The repository
has no `.gitignore`, so do not commit `node_modules/`.

Browser checks drive the built `dist/` in Chromium or WebKit. Playwright is not a project dependency:

```sh
npm install --prefix ~/pw playwright && ~/pw/node_modules/.bin/playwright install chromium webkit
PLAYWRIGHT_MODULE=~/pw/node_modules/playwright/index.mjs npm run test:browser
BROWSER=webkit PLAYWRIGHT_MODULE=~/pw/node_modules/playwright/index.mjs npm run test:browser
```

`LIVE_RPC=1` uses the real Ink RPC instead of a mock. `SHOTS=dir` saves screenshots.

## Hosting

Upload the contents of `dist/` to any static host, IPFS or an ENS name. Every asset URL is relative
and each page is its own `index.html`, so it works at a subpath and needs no rewrite rules. Opening
the files directly from disk (`file://`) does not work, because browsers block module scripts there.

`og:image` is a relative URL because the final address is not known. Some link unfurlers need an
absolute one: once the domain is fixed, change it in the four `index.html` files and rebuild.

## Configuration

Every address, the Ink network, the fee split, the charity allowlist and the campaign list live in
[`src/config/donink.ts`](src/config/donink.ts). The file documents each value. `DONINK_CHARITY_VAULT`
and `DONINK_CHARITY_HOOK` are empty strings until those contracts exist on Ink.

When the vault is deployed:

1. Set `DONINK_CHARITY_VAULT` and `DONINK_CHARITY_HOOK`.
2. Compare [`src/config/doninkCharityVaultAbi.ts`](src/config/doninkCharityVaultAbi.ts) with the
   verified contract. Its read-only views are **stubs written before deployment** and may need to change.
3. Set the campaign's `token` and `vaultCampaignId`, and add payout hashes to `receiptTxs`.
4. Update the pre-launch wording on the home page, in the descriptions in `index.html` and in the
   caption drawn into `public/og.png`, then build.

The impact ledger then reads the vault. If a read fails it says so and offers a retry. It never shows
a zero for a failed read.

Never put a private key or secret in this repository. Everything in it ships to the browser.

## What the site does not do

- It does not send nominations or drafts anywhere. They stay in `localStorage`; visitors can download
  them as JSON and pass them to BananaLabs.
- It does not launch tokens or send transactions. The only wallet requests are to connect, switch to
  Ink and add Ink.
- It does not verify a charity. The form checks formats only; BananaLabs still has to confirm
  501(c)(3) status, `.org` ownership and the X link.

## Checks

Results, the design review and its limitations are in [`docs/VALIDATION.md`](docs/VALIDATION.md).
Design tokens and components are in [`DESIGN.md`](DESIGN.md).
