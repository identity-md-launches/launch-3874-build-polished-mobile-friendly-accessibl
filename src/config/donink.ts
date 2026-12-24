/**
 * DONINK site configuration: the only file to edit when something is deployed on Ink.
 *
 * Everything here is public. Never put a private key, seed phrase or API secret in this file: the
 * site is a static export and every value below ships to the browser.
 *
 * After the vault or hook is deployed on Ink (57073):
 *   1. Paste the address into DONINK_CHARITY_VAULT / DONINK_CHARITY_HOOK.
 *   2. Check src/config/doninkCharityVaultAbi.ts against the deployed contract. Its views are stubs.
 *   3. Set `token` and `vaultCampaignId` on the campaign in CAMPAIGNS.
 *   4. Run `npm run build` and publish dist/.
 */

export type Address = `0x${string}`;
/** An address that does not exist yet is an empty string, never a placeholder address. */
export type MaybeAddress = Address | "";

/* ---------- Ink network ---------- */

export const INK = {
  chainId: 57073,
  name: "Ink",
  rpcUrl: "https://rpc-gel.inkonchain.com",
  explorerName: "Ink Explorer",
  explorerUrl: "https://explorer.inkonchain.com",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
} as const;

/* ---------- Addresses on Ink ---------- */

/** $DONINK, the live platform token. Separate from every charity campaign token. */
export const DONINK_TOKEN: Address = "0x3a1C386C736e640f85D72A384C52A006Bd3b3Bb8";

/** DoninkCharityVault. Empty until deployed on Ink; the site shows zeros and "Not deployed". */
export const DONINK_CHARITY_VAULT: MaybeAddress = "";

/** Donink charity hook. Empty until deployed on Ink. */
export const DONINK_CHARITY_HOOK: MaybeAddress = "";

/** Receives the BananaLabs 0.35% share. */
export const BANANALABS_LEDGER: Address = "0x506AEC168001d147af25844cCa71d53ca8235C52";

/** USDG on Ink, 6 decimals. */
export const USDG: Address = "0xe343167631d89B6Ffc58B88d6b7fB0228795491D";

/* ---------- Quote tokens a campaign can be paired with ---------- */

export const QUOTE_TOKENS = {
  ETH: { symbol: "ETH", decimals: 18, address: null, note: "Ink’s native token" },
  USDG: { symbol: "USDG", decimals: 6, address: USDG, note: "Dollar stablecoin on Ink" },
} as const;
export type QuoteSymbol = keyof typeof QUOTE_TOKENS;

/* ---------- Fee split, in basis points of swap volume (100 bps = 1%) ---------- */

export const FEE_BPS = {
  charity: 35n,
  bananaLabs: 35n,
  hookitHkt: 10n,
  hookitProtocol: 20n,
} as const;

/* ---------- Links ---------- */

export const LINKS = {
  hookitToken: `https://www.hookit.fun/token/${DONINK_TOKEN}`,
  aark: "https://www.aark.org/",
  aarkEndaoment: "https://app.endaoment.org/orgs/23-2090486",
} as const;

export const explorerAddress = (address: string) => `${INK.explorerUrl}/address/${address}`;
export const explorerTx = (hash: string) => `${INK.explorerUrl}/tx/${hash}`;

/* ---------- Verified charity allowlist ---------- */

export type PayoutRail = "endaoment" | "ink-wallet" | "x-escrow";

export const PAYOUT_RAILS: Record<PayoutRail, string> = {
  endaoment: "Endaoment DAF",
  "ink-wallet": "Ink vault",
  "x-escrow": "X-escrow",
};

/**
 * The launch studio offers these charities and no others. Add an entry only after 501(c)(3)
 * verification. Being listed here is not an endorsement by the charity.
 */
export const VERIFIED_CHARITIES = [
  {
    id: "aark",
    campaignNumber: 1,
    legalName: "The Aark Wildlife Rehabilitation and Education Center Inc.",
    ein: "23-2090486",
    address: "1531 Upper Stump Rd, Chalfont, PA 18914",
    website: LINKS.aark,
    endaoment: LINKS.aarkEndaoment,
    status: "Verified 501(c)(3), awaiting written sign-off and Hookit launch rails",
  },
] as const;

/* ---------- Campaigns shown on the impact ledger ---------- */

export interface Campaign {
  number: number;
  name: string;
  ticker: string;
  charityId: string;
  charityName: string;
  ein: string;
  rail: PayoutRail;
  /** Campaign token on Ink. Empty until launched. */
  token: MaybeAddress;
  /** Id inside DoninkCharityVault. Null until registered there. */
  vaultCampaignId: bigint | null;
  /** Hashes of payout transactions on Ink. Each one becomes a public explorer link. */
  receiptTxs: readonly `0x${string}`[];
}

export const CAMPAIGNS: readonly Campaign[] = [
  {
    number: 1,
    name: "FINK",
    ticker: "$FINK",
    charityId: "aark",
    charityName: "The Aark Wildlife Rehabilitation and Education Center Inc.",
    ein: "23-2090486",
    rail: "endaoment",
    token: "",
    vaultCampaignId: null,
    receiptTxs: [],
  },
];
