import { useCallback, useEffect, useState } from "react";
import { FeeSplit } from "../components/FeeSplit.tsx";
import { FoxScene } from "../components/FoxScene.tsx";
import { CheckIcon, ClockIcon } from "../components/Icons.tsx";
import { mount } from "../components/Layout.tsx";
import { CopyAddress, Out } from "../components/ui.tsx";
import { DONINK_TOKEN, INK, LINKS, VERIFIED_CHARITIES, explorerAddress } from "../config/donink.ts";
import { formatAmount } from "../lib/fees.ts";
import { readDoninkToken, type TokenFacts } from "../lib/ink.ts";
import { PAGES } from "../lib/paths.ts";

const aark = VERIFIED_CHARITIES[0];

function Hero() {
  return (
    <section className="hero wrap">
      <div className="hero-copy">
        <p className="eyebrow">BUILT ON INK L2 - LAUNCHING ON HOOKIT</p>
        <h1><span>Trade on Ink.</span> <span>Fund Real Causes.</span></h1>
        <p className="lede">When campaigns launch on Ink, Donink will route a fixed share of every swap’s protocol fee <span className="nowrap">on-chain</span> into segregated, verifiable charity vaults.</p>
        <div className="actions">
          <a className="btn btn-primary btn-large" href="#fink">Explore Campaign #1: $FINK</a>
          <a className="btn btn-large" href="#donink">About $DONINK</a>
        </div>
      </div>
      <FoxScene />
    </section>
  );
}

function Campaign() {
  return (
    <section id="fink" className="wrap campaign" aria-labelledby="fink-title">
      <div className="campaign-main">
        <h2 id="fink-title">Campaign #1: $FINK, for wildlife that needs a second chance</h2>
        <p className="badge badge-status"><span>PRE-LAUNCH -</span> <span>INK (57073) -</span> <span>CAMPAIGN 01 -</span> <span>COMMUNITY-ROUTED -</span> <span>UNAFFILIATED</span></p>
        <p>FINK ($FINK) is a community token planned to route swap fees to {aark.legalName}, a 501(c)(3) wildlife rehab clinic in Pennsylvania.</p>
        <dl className="facts">
          <div><dt>Beneficiary</dt><dd>{aark.legalName}</dd></div>
          <div><dt>Clinic</dt><dd>{aark.address}</dd></div>
          <div><dt>EIN</dt><dd>{aark.ein}</dd></div>
          <div><dt>Token contract</dt><dd>Not deployed. This page will list the address if $FINK launches.</dd></div>
        </dl>
        <div className="link-row">
          <Out href={LINKS.aark}>Visit aark.org</Out>
          <Out href={LINKS.aarkEndaoment}>View EIN {aark.ein} on Endaoment</Out>
        </div>
        <p className="muted">The Aark has not endorsed, partnered with, or launched this campaign.</p>
      </div>
      <div className="campaign-side">
        <div className="campaign-fees">
          <h3>Where each swap’s fee goes</h3>
          <FeeSplit />
        </div>
        <h3>What has to happen before launch</h3>
        <ul className="checks">
          <li className="done"><CheckIcon /><span><strong>Done:</strong> 501(c)(3) status verified</span></li>
          <li><ClockIcon /><span><strong>Pending:</strong> Aark’s written sign-off</span></li>
          <li><ClockIcon /><span><strong>Pending:</strong> Hookit Factory C / builder-hook activation</span></li>
        </ul>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="wrap section" aria-labelledby="how-title">
      <h2 id="how-title">From a swap to a clinic, in public</h2>
      <ol className="path">
        <li><h3>Someone swaps</h3><p>A campaign token trades on Ink and the swap pays a 1.00% fee.</p></li>
        <li><h3>The fee splits on-chain</h3><p>0.35% of the volume goes to that campaign’s own vault. No person holds it on the way.</p></li>
        <li><h3>The charity is paid</h3><p>Each payout is a public Ink transaction, listed on the <a href={PAGES.impact}>impact ledger</a>.</p></li>
      </ol>
      <p className="muted">This is how launched campaigns are designed to work. The vault and hook are not deployed on Ink yet.</p>
    </section>
  );
}

type ReadState = { status: "loading" } | { status: "ready"; facts: TokenFacts } | { status: "failed" };

function TokenPanel() {
  const [state, setState] = useState<ReadState>({ status: "loading" });
  const read = useCallback(() => {
    setState({ status: "loading" });
    readDoninkToken().then((facts) => setState({ status: "ready", facts }), () => setState({ status: "failed" }));
  }, []);
  useEffect(read, [read]);
  const value = (pick: (f: TokenFacts) => string) =>
    state.status === "ready" ? pick(state.facts) : <span className="muted">{state.status === "loading" ? "Reading from Ink…" : "Unavailable"}</span>;
  return (
    <section id="donink" className="wrap section token" aria-labelledby="donink-title">
      <div>
        <h2 id="donink-title">$DONINK, the platform token</h2>
        <p>$DONINK is live on Ink. It is a community and ecosystem token, separate from individual charity campaigns. Buying it is not a donation.</p>
        <p>It carries no equity, no yield and no return.</p>
        <div className="link-row">
          <Out href={LINKS.hookitToken}>View $DONINK on Hookit</Out>
          <Out href={explorerAddress(DONINK_TOKEN)}>View $DONINK on Ink Explorer</Out>
        </div>
      </div>
      <div>
        <dl className="facts" aria-busy={state.status === "loading"}>
          <div><dt>Name</dt><dd>{value((f) => f.name)}</dd></div>
          <div><dt>Symbol</dt><dd>{value((f) => f.symbol)}</dd></div>
          <div><dt>Total supply</dt><dd className="num">{value((f) => formatAmount(f.totalSupply, f.decimals, 2))}</dd></div>
          <div><dt>Network</dt><dd>{INK.name} ({INK.chainId})</dd></div>
          <div><dt>Contract</dt><dd><CopyAddress value={DONINK_TOKEN} label="the $DONINK contract address" /></dd></div>
        </dl>
        <p className="note" role="status">
          {state.status === "ready" && `Name, symbol and supply read from Ink at block ${state.facts.block.toLocaleString("en-US")}.`}
          {state.status === "failed" && "Unable to reach the Ink RPC. Check your connection, then read again."}
        </p>
        {state.status === "failed" && <button type="button" className="btn" onClick={read}>Read from Ink again</button>}
      </div>
    </section>
  );
}

function Nominate() {
  return (
    <section className="wrap section closing" aria-labelledby="next-title">
      <h2 id="next-title">Know a charity that belongs here?</h2>
      <p>Nominate any US 501(c)(3). Each one is verified before any campaign.</p>
      <div className="actions">
        <a className="btn" href={PAGES.submit}>Nominate a charity</a>
        <a className="btn" href={PAGES.launch}>Draft a campaign</a>
      </div>
    </section>
  );
}

mount("home", <><Hero /><Campaign /><HowItWorks /><TokenPanel /><Nominate /></>);
