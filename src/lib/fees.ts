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

/** How numbers are written: the decimal separator and the character between groups of three digits. */
export interface NumberStyle { decimal: string; group: string }

/** The style this site prints amounts in. */
const SITE_STYLE: NumberStyle = { decimal: ".", group: "," };

export function numberStyle(locale: string): NumberStyle {
  const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn" }).formatToParts(1234567.8);
  const find = (type: string, fallback: string) => parts.find((p) => p.type === type)?.value ?? fallback;
  return { decimal: find("decimal", "."), group: find("group", ",") };
}

/** Rewrites text as plain digits with a point, or returns null when it does not follow the style. */
function readAs(text: string, { decimal, group }: NumberStyle): string | null {
  const pieces = text.split(decimal);
  if (pieces.length > 2) return null;
  const [whole = "", fraction = ""] = pieces;
  // Every kind of space counts as the same separator: keyboards cannot type the narrow one French uses.
  const groups = whole.split(/\s/.test(group) ? /\s/ : group);
  const grouped = groups.length > 1;
  if (grouped && !(/^[1-9]\d{0,2}$/.test(groups[0]!) && groups.slice(1).every((g) => /^\d{3}$/.test(g)))) return null;
  const digits = groups.join("");
  return /^\d*$/.test(digits + fraction) && digits + fraction !== "" ? `${digits}.${fraction}` : null;
}

/**
 * Reads a typed amount into smallest units without ever passing through a float. The text may follow
 * the visitor's own number style or the one the site prints. When both apply and give different
 * amounts, as with "1,234" in French, it is refused instead of guessed.
 */
export function parseAmount(input: string, decimals: number, symbol: string, style: NumberStyle = SITE_STYLE): ParsedAmount {
  const text = input.trim();
  if (text === "") return { ok: false, error: `Enter a swap volume in ${symbol}, for example 100` };
  const bySite = readAs(text, SITE_STYLE);
  const byVisitor = readAs(text, style);
  if (bySite && byVisitor && bySite !== byVisitor) {
    return { ok: false, error: `${text} can mean two amounts. Enter ${text.replace(/\D/g, "")} for thousands, or ${text}0 for a decimal` };
  }
  const read = bySite ?? byVisitor;
  if (!read) {
    const name = style.decimal === "," ? "comma" : "point";
    return { ok: false, error: `Use digits and one decimal ${name}, for example 2${style.decimal}5 or 1234${style.decimal}5` };
  }
  const [whole = "", fraction = ""] = read.split(".");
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
