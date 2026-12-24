import { isAddress } from "viem";

export type Payout = "endaoment" | "ink-wallet" | "x-profile";

export interface NominationInput {
  legalName: string;
  ein: string;
  website: string;
  payout: Payout | "";
  inkWallet: string;
  xHandle: string;
  story: string;
  contact: string;
  consent: boolean;
}

export type Errors<T> = Partial<Record<keyof T, string>>;

export const STORY_MAX = 1200;

/** Nine digits typed without a hyphen become XX-XXXXXXX. Anything else is returned trimmed. */
export function formatEin(value: string): string {
  const text = value.trim();
  const digits = text.replace(/[\s-]/g, "");
  return /^\d{9}$/.test(digits) ? `${digits.slice(0, 2)}-${digits.slice(2)}` : text;
}

export const isEin = (value: string) => /^\d{2}-\d{7}$/.test(value) && !value.startsWith("00-");

/** Returns a normalized https or http URL, or null when the text is not a public website. */
export function parseWebsite(value: string): URL | null {
  const text = value.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
    if (!/^([a-z\d-]+\.)+[a-z][a-z\d-]+$/i.test(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

const SOCIAL_HOSTS = /(^|\.)(x|twitter|facebook|instagram|linktr|tiktok|youtube|t)\.(com|ee|me|co)$/i;
const isDotOrg = (url: URL) => /\.org$/i.test(url.hostname);

/** First path segments that X uses for its own pages, so they are never a profile. */
const X_ROUTES = new Set(["i", "home", "explore", "search", "hashtag", "notifications", "messages", "bookmarks", "lists", "communities", "settings", "account", "compose", "intent", "share", "login", "logout", "signup", "oauth", "about", "jobs", "download", "tos", "privacy"]);

/** Accepts @name, name or a link to an X profile, and returns the bare handle or null. */
export function parseXHandle(value: string): string | null {
  const text = value.trim();
  const link = /^(?:https?:\/\/)?(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com\/([^/?#]+)\/?(?:[?#].*)?$/i.exec(text);
  const handle = link ? link[1]! : text.replace(/^@/, "");
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) && !X_ROUTES.has(handle.toLowerCase()) ? handle : null;
}

export function validateNomination(input: NominationInput): Errors<NominationInput> {
  const errors: Errors<NominationInput> = {};
  if (input.legalName.trim().length < 3) errors.legalName = "Enter the organization's full legal name, as the IRS lists it";
  if (!isEin(formatEin(input.ein))) errors.ein = "Enter a nine-digit EIN in the form XX-XXXXXXX, for example 12-3456789";

  const site = parseWebsite(input.website);
  const needsOrg = input.payout === "ink-wallet" || input.payout === "x-profile";
  if (!site) errors.website = "Enter the charity's website, for example https://www.example.org";
  else if (SOCIAL_HOSTS.test(site.hostname)) errors.website = "Enter the charity's own website, not a social profile";
  else if (needsOrg && !isDotOrg(site)) errors.website = "This payout option needs the charity's official .org website. Enter it, or choose Endaoment";

  if (!input.payout) errors.payout = "Choose how the charity should be paid";
  if (input.payout === "ink-wallet" && !isAddress(input.inkWallet.trim())) {
    errors.inkWallet = "Enter the charity's Ink address: 0x followed by 40 characters";
  }

  if (input.xHandle.trim()) {
    if (!parseXHandle(input.xHandle)) errors.xHandle = "Enter the charity’s @handle or a link to its X profile";
  } else if (input.payout === "x-profile") {
    errors.xHandle = "Enter the X handle linked from the charity's .org website";
  }

  const story = input.story.trim().length;
  if (story < 20) errors.story = "Describe the campaign in at least 20 characters";
  else if (story > STORY_MAX) errors.story = `Shorten the story to ${STORY_MAX} characters or fewer`;
  if (!input.consent) errors.consent = "Tick this box to confirm you understand the review";
  return errors;
}

export interface DraftInput {
  charityId: string;
  name: string;
  ticker: string;
}

export function validateDraft(input: DraftInput, allowlist: readonly { id: string }[]): Errors<DraftInput> {
  const errors: Errors<DraftInput> = {};
  if (!allowlist.some((c) => c.id === input.charityId)) errors.charityId = "Choose a charity from the verified list";
  const name = input.name.trim();
  if (name.length < 2 || name.length > 32) errors.name = "Enter a token name of 2 to 32 characters";
  if (!/^[A-Z0-9]{2,10}$/.test(input.ticker)) errors.ticker = "Enter a ticker of 2 to 10 letters or digits";
  return errors;
}
