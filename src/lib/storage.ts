import type { Payout } from "./validation.ts";
import type { QuoteSymbol } from "../config/donink.ts";

/** Everything the site saves stays in this browser. There is no server. */

export interface Nomination {
  id: string;
  savedAt: string;
  legalName: string;
  ein: string;
  website: string;
  payout: Payout;
  inkWallet: string;
  xHandle: string;
  story: string;
  contact: string;
}

export interface Draft {
  id: string;
  savedAt: string;
  charityId: string;
  name: string;
  ticker: string;
  quote: QuoteSymbol;
  /** Small PNG data URL made in the browser, or an empty string. */
  logo: string;
  /** Connected address when the draft was saved, or an empty string. */
  proposer: string;
}

const KEYS = { nominations: "donink.nominations.v1", drafts: "donink.drafts.v1" } as const;
interface Shapes { nominations: Nomination; drafts: Draft }

export function load<K extends keyof Shapes>(kind: K): Shapes[K][] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEYS[kind]) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => v && typeof v === "object" && typeof v.id === "string") : [];
  } catch {
    return [];
  }
}

/** False when the browser refuses to store it (private mode, full storage). */
export function save<K extends keyof Shapes>(kind: K, items: Shapes[K][]): boolean {
  try {
    localStorage.setItem(KEYS[kind], JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function downloadJson(filename: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};
