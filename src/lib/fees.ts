import { FEE_BPS } from "../config/donink.ts";

const BPS = 10_000n;

export interface FeeSplit {
  charity: bigint;
  bananaLabs: bigint;
  hookit: bigint;
  hookitHkt: bigint;
  hookitProtocol: bigint;
  total: bigint;
}

/** Splits a swap volume, in the token's smallest unit. Every share rounds down, as Solidity does. */
export function splitFee(volume: bigint): FeeSplit {
  if (volume < 0n) throw new RangeError("Volume must be zero or more");
  const share = (bps: bigint) => (volume * bps) / BPS;
  const charity = share(FEE_BPS.charity);
  const bananaLabs = share(FEE_BPS.bananaLabs);
  const hookitHkt = share(FEE_BPS.hookitHkt);
  const hookitProtocol = share(FEE_BPS.hookitProtocol);
  const hookit = hookitHkt + hookitProtocol;
  return { charity, bananaLabs, hookit, hookitHkt, hookitProtocol, total: charity + bananaLabs + hookit };
}

export type ParsedAmount = { ok: true; units: bigint } | { ok: false; error: string };

/** Reads a typed amount into smallest units without ever passing through a float. */
export function parseAmount(input: string, decimals: number, symbol: string): ParsedAmount {
  const text = input.trim().replace(/,/g, "");
  if (text === "") return { ok: false, error: `Enter a swap volume in ${symbol}, for example 100` };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return { ok: false, error: "Use digits and one decimal point, for example 2.5" };
  const [whole = "", fraction = ""] = text.split(".");
  if (whole.length > 15) return { ok: false, error: "Enter a volume below 1,000,000,000,000,000" };
  if (fraction.length > decimals) return { ok: false, error: `Use at most ${decimals} decimal places for ${symbol}` };
  return { ok: true, units: BigInt((whole || "0") + fraction.padEnd(decimals, "0")) };
}

/** Exact decimal string with thousands separators and no trailing zeros. */
export function formatAmount(units: bigint, decimals: number, maxFraction = decimals): string {
  const digits = units.toString().padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fraction = digits.slice(digits.length - decimals).slice(0, maxFraction).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}
