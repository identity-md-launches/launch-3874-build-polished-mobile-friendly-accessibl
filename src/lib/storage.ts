import { useCallback, useEffect, useState } from "react";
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

/**
 * Applies one change to the list as it is stored now, not as this tab last saw it, so tabs never
 * overwrite each other. Null when the browser refuses to store it (private mode, full storage).
 */
export async function update<K extends keyof Shapes>(kind: K, change: (latest: Shapes[K][]) => Shapes[K][]): Promise<Shapes[K][] | null> {
  const write = () => {
    try {
      const next = change(load(kind));
      localStorage.setItem(KEYS[kind], JSON.stringify(next));
      return next;
    } catch {
      return null;
    }
  };
  // Web Locks needs HTTPS or localhost. Without it the read and write still run in one synchronous step.
  if (!navigator.locks) return write();
  return new Promise((resolve) => {
    navigator.locks.request(KEYS[kind], async () => {
      resolve(write());
      // WebKit shows a write to other tabs a moment later, so the next tab in line waits for it.
      await new Promise((settled) => setTimeout(settled, 100));
    }).catch(() => resolve(write()));
  });
}

export const put = <T extends { id: string }>(item: T) => (latest: T[]) => [item, ...latest.filter((x) => x.id !== item.id)];
export const remove = <T extends { id: string }>(id: string) => (latest: T[]) => latest.filter((x) => x.id !== id);

/** The saved list, kept in step with other tabs, and a function that changes it. */
export function useSaved<K extends keyof Shapes>(kind: K) {
  const [items, setItems] = useState(() => load(kind));
  useEffect(() => {
    const refresh = () => setItems(load(kind));
    const onStorage = (event: StorageEvent) => { if (event.key === KEYS[kind] || event.key === null) refresh(); };
    // A page restored by the Back button missed any storage events sent while it was frozen.
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onShow);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("pageshow", onShow); };
  }, [kind]);
  const commit = useCallback(async (change: (latest: Shapes[K][]) => Shapes[K][]) => {
    const next = await update(kind, change);
    if (next) setItems(next);
    return next !== null;
  }, [kind]);
  return [items, commit] as const;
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
