import { createPublicClient, defineChain, http, type PublicClient } from "viem";
import { DONINK_CHARITY_VAULT, DONINK_TOKEN, CAMPAIGNS, INK, type Address, type Campaign, type MaybeAddress } from "../config/donink.ts";
import { doninkCharityVaultAbi, erc20ViewsAbi } from "../config/doninkCharityVaultAbi.ts";

/** Built from the config file, so the wallet, the reads and the links share one definition of Ink. */
export const inkChain = defineChain({
  id: INK.chainId,
  name: INK.name,
  nativeCurrency: INK.nativeCurrency,
  rpcUrls: { default: { http: [INK.rpcUrl] } },
  blockExplorers: { default: { name: INK.explorerName, url: INK.explorerUrl } },
});

export type Reader = Pick<PublicClient, "readContract" | "getBlockNumber">;

let shared: Reader | undefined;
const client = (): Reader =>
  (shared ??= createPublicClient({ chain: inkChain, transport: http(INK.rpcUrl, { timeout: 12_000, retryCount: 1 }) }));

export interface TokenFacts { name: string; symbol: string; totalSupply: bigint; decimals: number; block: bigint }

export async function readDoninkToken(reader: Reader = client()): Promise<TokenFacts> {
  const view = { address: DONINK_TOKEN, abi: erc20ViewsAbi } as const;
  const [name, symbol, totalSupply, decimals, block] = await Promise.all([
    reader.readContract({ ...view, functionName: "name" }),
    reader.readContract({ ...view, functionName: "symbol" }),
    reader.readContract({ ...view, functionName: "totalSupply" }),
    reader.readContract({ ...view, functionName: "decimals" }),
    reader.getBlockNumber(),
  ]);
  return { name, symbol, totalSupply, decimals, block };
}

export interface Amounts { eth: bigint; usdg: bigint }
export const ZERO: Amounts = { eth: 0n, usdg: 0n };

export interface Ledger {
  source: "not-deployed" | "chain";
  campaignCount: bigint;
  accrued: Amounts;
  disbursed: Amounts;
  /** Vault balance by campaign number. A campaign missing here is not registered in the vault. */
  balances: ReadonlyMap<number, Amounts>;
}

/** What the ledger truthfully shows before a vault exists. */
export const EMPTY_LEDGER: Ledger = { source: "not-deployed", campaignCount: 0n, accrued: ZERO, disbursed: ZERO, balances: new Map() };

/** Reads the vault once DONINK_CHARITY_VAULT is set. A failed read rejects; it never becomes a zero. */
export async function readLedger(
  vault: MaybeAddress = DONINK_CHARITY_VAULT,
  campaigns: readonly Campaign[] = CAMPAIGNS,
  reader: Reader = client(),
): Promise<Ledger> {
  if (!vault) return EMPTY_LEDGER;
  const view = { address: vault as Address, abi: doninkCharityVaultAbi } as const;
  const pair = ([eth, usdg]: readonly [bigint, bigint]): Amounts => ({ eth, usdg });
  const registered = campaigns.filter((c) => c.vaultCampaignId !== null);
  const [campaignCount, accrued, disbursed, balances] = await Promise.all([
    reader.readContract({ ...view, functionName: "campaignCount" }),
    reader.readContract({ ...view, functionName: "totalAccrued" }),
    reader.readContract({ ...view, functionName: "totalDisbursed" }),
    Promise.all(registered.map(async (c) => {
      const balance = await reader.readContract({ ...view, functionName: "campaignBalance", args: [c.vaultCampaignId!] });
      return [c.number, pair(balance)] as const;
    })),
  ]);
  return { source: "chain", campaignCount, accrued: pair(accrued), disbursed: pair(disbursed), balances: new Map(balances) };
}
