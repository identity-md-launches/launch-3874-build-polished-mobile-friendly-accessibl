import assert from "node:assert/strict";
import { test } from "node:test";
import { getAddress } from "viem";
import { BANANALABS_LEDGER, CAMPAIGNS, DONINK_CHARITY_HOOK, DONINK_CHARITY_VAULT, DONINK_TOKEN, INK, USDG, VERIFIED_CHARITIES, type Campaign } from "../../src/config/donink.ts";
import { formatAmount, numberStyle, parseAmount, splitFee } from "../../src/lib/fees.ts";
import { readLedger, type Reader } from "../../src/lib/ink.ts";
import { formatEin, isEin, parseWebsite, parseXHandle, validateDraft, validateNomination, type NominationInput } from "../../src/lib/validation.ts";

test("config: checksummed addresses on Ink, vault and hook empty until deployed", () => {
  assert.equal(INK.chainId, 57073);
  for (const a of [DONINK_TOKEN, BANANALABS_LEDGER, USDG]) assert.equal(getAddress(a), a);
  assert.equal(DONINK_CHARITY_VAULT, "");
  assert.equal(DONINK_CHARITY_HOOK, "");
});

test("fees: 100 ETH splits 0.35 / 0.35 / 0.30 and totals 1.00", () => {
  const s = splitFee(100n * 10n ** 18n);
  assert.deepEqual([s.charity, s.bananaLabs, s.hookit, s.total].map((v) => formatAmount(v, 18)), ["0.35", "0.35", "0.3", "1"]);
  assert.equal(formatAmount(s.hookitHkt, 18), "0.1");
  assert.equal(formatAmount(s.hookitProtocol, 18), "0.2");
});

test("fees: shares round down to the token's smallest unit and always sum to the total", () => {
  const s = splitFee(1_234_567n);
  assert.equal(s.charity, 4320n);
  assert.equal(s.total, s.charity + s.bananaLabs + s.hookit);
  assert.equal(splitFee(1n).total, 0n);
});

test("amounts: exact parsing and formatting, no floats", () => {
  assert.deepEqual(parseAmount("1,234.5", 6, "USDG"), { ok: true, units: 1_234_500_000n });
  assert.deepEqual(parseAmount("0.000000000000000001", 18, "ETH"), { ok: true, units: 1n });
  for (const bad of ["", "abc", "-1", "1.2.3", "1e5", "."]) assert.equal(parseAmount(bad, 18, "ETH").ok, false, bad);
  assert.equal(parseAmount("0.0000001", 6, "USDG").ok, false);
  assert.equal(formatAmount(1_234_500_000n, 6), "1,234.5");
  assert.equal(formatAmount(0n, 18), "0");
});

test("amounts: grouping must be exact, and the visitor's own decimal separator works", () => {
  const read = (text: string, locale: string) => { const r = parseAmount(text, 6, "USDG", numberStyle(locale)); return r.ok ? formatAmount(r.units, 6) : null; };
  const cases: [locale: string, text: string, expected: string | null][] = [
    ["en-US", "2.5", "2.5"], ["en-US", "2.", "2"], ["en-US", ".5", "0.5"], ["en-US", "1,234", "1,234"], ["en-US", "1,234,567.89", "1,234,567.89"], ["en-US", "1.234", "1.234"],
    ["en-US", "2,5", null], ["en-US", "12,34,5", null], ["en-US", "1,2345", null], ["en-US", "0,125", null], ["en-US", "1234,567", null], ["en-US", ",", null], ["en-US", "1.234,5", null],
    ["fr-FR", "2,5", "2.5"], ["fr-FR", "2.5", "2.5"], ["fr-FR", "0,125", "0.125"], ["fr-FR", "1 234,5", "1,234.5"], ["fr-FR", "1\u202f234,5", "1,234.5"], ["fr-FR", "12,34,5", null],
    ["fr-FR", "1,234", null], ["fr-FR", "1,2340", "1.234"], ["fr-FR", "1,234.5", "1,234.5"], ["fr-FR", "1.234", "1.234"],
    ["de-DE", "1.234,5", "1,234.5"], ["de-DE", "2,5", "2.5"], ["de-DE", "1.234", null], ["de-DE", "1.234.567", "1,234,567"],
  ];
  for (const [locale, text, expected] of cases) assert.equal(read(text, locale), expected, `${text} in ${locale}`);
  const refused = parseAmount("1,234", 18, "ETH", numberStyle("fr-FR"));
  assert.ok(!refused.ok && refused.error.includes("1234 for thousands, or 1,2340 for a decimal"));
});

test("EIN: format and normalization", () => {
  assert.equal(formatEin("232090486"), "23-2090486");
  assert.ok(isEin("23-2090486"));
  for (const bad of ["23-209048", "2-32090486", "00-1234567", "ab-1234567", "232090486"]) assert.ok(!isEin(bad), bad);
});

test("website and X handle parsing", () => {
  assert.equal(parseWebsite("www.aark.org")?.hostname, "www.aark.org");
  for (const bad of ["", "aark", "javascript:alert(1)", "http://user:pw@aark.org", "ftp://aark.org", "https://1.2.3.4"]) assert.equal(parseWebsite(bad), null, bad);
  assert.equal(parseXHandle("@Some_Org"), "Some_Org");
  assert.equal(parseXHandle("https://x.com/Some_Org?s=20"), "Some_Org");
  for (const link of ["x.com/Some_Org", "https://twitter.com/Some_Org/", "https://mobile.twitter.com/Some_Org"]) assert.equal(parseXHandle(link), "Some_Org", link);
  for (const bad of ["https://x.com/i/lists/123", "https://x.com/i", "https://x.com/Some_Org/status/1", "https://x.com/home", "https://x.com/", "https://x.com/search?q=owl", "https://x.com.example.com/Some_Org", "https://example.org/Some_Org", "Some_Org/lists"]) assert.equal(parseXHandle(bad), null, bad);
  assert.equal(parseXHandle("way_too_long_for_a_handle"), null);
});

const valid: NominationInput = {
  legalName: "Example Rescue Inc.", ein: "12-3456789", website: "https://example.org", payout: "endaoment",
  inkWallet: "", xHandle: "", story: "Funds a new recovery ward for owls.", contact: "", consent: true,
};

test("nomination: required fields, consent and rail-specific rules", () => {
  assert.deepEqual(validateNomination(valid), {});
  assert.ok(validateNomination({ ...valid, consent: false }).consent);
  assert.ok(validateNomination({ ...valid, payout: "" }).payout);
  assert.ok(validateNomination({ ...valid, payout: "ink-wallet", website: "example.com", inkWallet: USDG }).website);
  assert.ok(validateNomination({ ...valid, payout: "ink-wallet", inkWallet: "0x12" }).inkWallet);
  assert.deepEqual(validateNomination({ ...valid, payout: "ink-wallet", inkWallet: USDG }), {});
  assert.ok(validateNomination({ ...valid, payout: "x-profile" }).xHandle);
  assert.ok(validateNomination({ ...valid, website: "https://x.com/example" }).website);
});

test("draft: only allowlisted charities", () => {
  assert.deepEqual(validateDraft({ charityId: "aark", name: "FINK", ticker: "FINK" }, VERIFIED_CHARITIES), {});
  assert.ok(validateDraft({ charityId: "other", name: "FINK", ticker: "FINK" }, VERIFIED_CHARITIES).charityId);
  assert.ok(validateDraft({ charityId: "aark", name: "F", ticker: "$F" }, VERIFIED_CHARITIES).ticker);
});

test("ledger: zeros without a vault, live values with one, and a failed read is never a zero", async () => {
  const none = await readLedger();
  assert.equal(none.source, "not-deployed");
  assert.equal(none.accrued.eth + none.disbursed.usdg + none.campaignCount, 0n);

  const values: Record<string, unknown> = { campaignCount: 1n, totalAccrued: [5n, 6n], totalDisbursed: [3n, 4n], campaignBalance: [2n, 2n] };
  const reader = { readContract: async ({ functionName }: { functionName: string }) => values[functionName] } as unknown as Reader;
  const campaigns: Campaign[] = [{ ...CAMPAIGNS[0]!, vaultCampaignId: 1n }];
  const live = await readLedger(USDG, campaigns, reader);
  assert.equal(live.source, "chain");
  assert.deepEqual(live.accrued, { eth: 5n, usdg: 6n });
  assert.deepEqual(live.balances.get(1), { eth: 2n, usdg: 2n });

  const broken = { readContract: async () => { throw new Error("down"); } } as unknown as Reader;
  await assert.rejects(readLedger(USDG, campaigns, broken));
});
