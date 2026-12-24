import type { PayoutRail } from "../config/donink.ts";

/** Invented data for the ledger's "Show sample data" switch. None of these charities exist. */
export const SAMPLE_ROWS: { name: string; ticker: string; charity: string; ein: string; rail: PayoutRail; balance: string; receipts: string[] }[] = [
  { name: "Sample River", ticker: "$SAMPLE1", charity: "Example River Rescue (invented)", ein: "00-0000001", rail: "endaoment", balance: "0.84 ETH", receipts: ["Sample receipt A", "Sample receipt B"] },
  { name: "Sample Shelter", ticker: "$SAMPLE2", charity: "Example Night Shelter (invented)", ein: "00-0000002", rail: "ink-wallet", balance: "1,250 USDG", receipts: ["Sample receipt C"] },
  { name: "Sample Clinic", ticker: "$SAMPLE3", charity: "Example Eye Clinic (invented)", ein: "00-0000003", rail: "x-escrow", balance: "310.5 USDG", receipts: [] },
];
export const SAMPLE_TOTALS = {
  campaigns: "3",
  accrued: ["2.14 ETH", "4,060.5 USDG"],
  disbursed: ["1.3 ETH", "2,500 USDG"],
};
