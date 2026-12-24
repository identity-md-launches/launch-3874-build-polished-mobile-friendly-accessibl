import { parseAbi } from "viem";

/**
 * Read-only ABI STUBS for DoninkCharityVault.
 *
 * The vault is not deployed yet, so these signatures are the views this site expects, not a record
 * of a deployed contract. Compare them with the verified source on the Ink explorer before setting
 * DONINK_CHARITY_VAULT. There are no write functions here on purpose: the site only reads.
 *
 * Every pair returns ETH in wei (18 decimals) and USDG in its smallest unit (6 decimals).
 */
export const doninkCharityVaultAbi = parseAbi([
  "function campaignCount() view returns (uint256)",
  "function totalAccrued() view returns (uint256 ethAmount, uint256 usdgAmount)",
  "function totalDisbursed() view returns (uint256 ethAmount, uint256 usdgAmount)",
  "function campaignToken(uint256 campaignId) view returns (address)",
  "function campaignBalance(uint256 campaignId) view returns (uint256 ethAmount, uint256 usdgAmount)",
]);

/** The three ERC-20 views the home page reads from $DONINK. */
export const erc20ViewsAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function decimals() view returns (uint8)",
]);
