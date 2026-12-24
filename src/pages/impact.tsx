import { useCallback, useEffect, useState, type ReactNode } from "react";
import { InfoIcon } from "../components/Icons.tsx";
import { mount } from "../components/Layout.tsx";
import { Out } from "../components/ui.tsx";
import { CAMPAIGNS, DONINK_CHARITY_VAULT, explorerAddress, explorerTx, PAYOUT_RAILS } from "../config/donink.ts";
import { formatAmount } from "../lib/fees.ts";
import { EMPTY_LEDGER, readLedger, type Amounts, type Ledger } from "../lib/ink.ts";
import { SAMPLE_ROWS, SAMPLE_TOTALS } from "../lib/sample.ts";

const both = (a: Amounts) => [`${formatAmount(a.eth, 18)} ETH`, `${formatAmount(a.usdg, 6)} USDG`];
type State = { status: "loading" } | { status: "ready"; ledger: Ledger } | { status: "failed" };

function Totals({ campaigns, accrued, disbursed, sample }: { campaigns: string; accrued: string[]; disbursed: string[]; sample: boolean }) {
  const item = (label: string, values: string[]) => (
    <div><dt>{label}{sample && <span className="tag">Sample</span>}</dt><dd className="num">{values.map((v) => <span key={v}>{v}</span>)}</dd></div>
  );
  return <dl className="totals">{item("Total campaigns", [campaigns])}{item("Vault accrued", accrued)}{item("Disbursed to charities", disbursed)}</dl>;
}

const HEADS = ["Campaign token", "Charity and EIN", "Payout rail", "Vault balance", "Public receipts"];
function Row({ cells }: { cells: ReactNode[] }) {
  return <tr role="row">{cells.map((cell, i) => i === 0 ? <th key={i} role="rowheader" scope="row" data-label={HEADS[i]}><div>{cell}</div></th> : <td key={i} role="cell" data-label={HEADS[i]}><div>{cell}</div></td>)}</tr>;
}

function ImpactPage() {
  const [sample, setSample] = useState(false);
  const [state, setState] = useState<State>(DONINK_CHARITY_VAULT ? { status: "loading" } : { status: "ready", ledger: EMPTY_LEDGER });
  const read = useCallback(() => {
    if (!DONINK_CHARITY_VAULT) return;
    setState({ status: "loading" });
    readLedger().then((ledger) => setState({ status: "ready", ledger }), () => setState({ status: "failed" }));
  }, []);
  useEffect(read, [read]);
  const ledger = state.status === "ready" ? state.ledger : null;
  const wait = state.status === "loading" ? "Reading…" : "Unavailable";

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Impact ledger</h1>
        <p className="lede">Every vault balance and payout, with a link to check it on Ink.</p>
      </div>

      <section aria-labelledby="totals-title" className={sample ? "sample" : ""}>
        <div className="title-row">
          <h2 id="totals-title">{sample ? "Platform totals, sample data" : "Platform totals"}</h2>
          <button type="button" role="switch" aria-checked={sample} className="switch" onClick={() => setSample(!sample)}><span className="switch-track" aria-hidden="true" />Show sample data (demo)</button>
        </div>
        <div role="status">
          {sample && <p className="sample-note"><InfoIcon /><span><strong>Demo: this is sample data.</strong> The numbers, tokens and charities below are invented to show how the ledger will look. No funds have moved.</span></p>}
        </div>
        {sample
          ? <Totals sample campaigns={SAMPLE_TOTALS.campaigns} accrued={SAMPLE_TOTALS.accrued} disbursed={SAMPLE_TOTALS.disbursed} />
          : <Totals sample={false} campaigns={ledger ? ledger.campaignCount.toString() : wait} accrued={ledger ? both(ledger.accrued) : [wait]} disbursed={ledger ? both(ledger.disbursed) : [wait]} />}
        {!sample && ledger?.source === "not-deployed" && <p className="muted">All totals are zero because no campaign has launched and the charity vault is not deployed on Ink yet.</p>}
        {!sample && ledger?.source === "chain" && DONINK_CHARITY_VAULT && <p className="muted">Read from <Out href={explorerAddress(DONINK_CHARITY_VAULT)}>DoninkCharityVault on Ink</Out></p>}
        {!sample && state.status === "failed" && <div role="alert"><p className="error">Unable to read the vault from Ink. Check your connection, then read again.</p><button type="button" className="btn" onClick={read}>Read from Ink again</button></div>}

        <h2 id="campaigns-title">{sample ? "Campaigns, sample data" : "Campaigns"}</h2>
        <table role="table" className="ledger" aria-labelledby="campaigns-title">
          <thead role="rowgroup"><tr role="row">{HEADS.map((h) => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr></thead>
          <tbody role="rowgroup">
            {sample
              ? SAMPLE_ROWS.map((r) => <Row key={r.ticker} cells={[
                  <><strong>{r.ticker}</strong><p className="muted">{r.name} <span className="tag">Sample</span></p></>,
                  <>{r.charity}<p className="muted">EIN {r.ein}</p></>, PAYOUT_RAILS[r.rail], <span className="num">{r.balance}</span>,
                  r.receipts.length ? <>{r.receipts.map((x) => <p key={x}>{x}</p>)}<p className="muted">No link in demo</p></> : "None yet"]} />)
              : CAMPAIGNS.map((c) => {
                  const balance = ledger?.balances.get(c.number) ?? (ledger ? { eth: 0n, usdg: 0n } : null);
                  return <Row key={c.number} cells={[
                    <><strong>{c.ticker}</strong><p className="muted">{c.token ? <Out href={explorerAddress(c.token)}>View token on Ink</Out> : `Campaign #${c.number}, pre-launch`}</p></>,
                    <>{c.charityName}<p className="muted">EIN {c.ein}, unaffiliated</p></>,
                    <>{PAYOUT_RAILS[c.rail]}{!c.token && <p className="muted">Planned</p>}</>,
                    balance ? <span className="num">{both(balance).map((v) => <span className="line" key={v}>{v}</span>)}</span> : wait,
                    c.receiptTxs.length ? c.receiptTxs.map((tx) => <p key={tx}><Out href={explorerTx(tx)}>{`Payout ${tx.slice(0, 10)}…${tx.slice(-6)}`}</Out></p>) : <>None yet<p className="muted">Payout transactions will link to Ink Explorer</p></>]} />;
                })}
          </tbody>
        </table>
      </section>

      <section className="claims" aria-labelledby="claims-title">
        <h2 id="claims-title">Nonprofit claim status</h2>
        <p>No funds are waiting to be claimed. Escrow opens only after the vault is deployed on Ink. For charities paid through their X profile, it is designed to work like this:</p>
        <ol className="path">
          <li><h3>Funds wait in escrow</h3><p>The escrow is keyed by <code>keccak256(numeric X user id)</code>. If the charity changes its handle, the same account can still claim. A lookalike account has a different numeric ID.</p></li>
          <li><h3>A claim waits 48 hours</h3><p>The charity names a claim wallet and a 48-hour timelock starts. If the account was hijacked, the claim can be cancelled before the timelock ends.</p></li>
          <li><h3>Unclaimed funds still go to charity</h3><p>After 90–180 days unclaimed, funds go strictly to a vetted 501(c)(3) or DAF such as Endaoment. They never go to operations.</p></li>
        </ol>
      </section>
    </div>
  );
}

mount("impact", <ImpactPage />);
