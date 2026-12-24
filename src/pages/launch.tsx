import { useState, type ChangeEvent, type FormEvent } from "react";
import { FeeSplit } from "../components/FeeSplit.tsx";
import { CheckIcon, LockIcon } from "../components/Icons.tsx";
import { mount } from "../components/Layout.tsx";
import { Simulator } from "../components/Simulator.tsx";
import { Field, Out, useFocusFirstError } from "../components/ui.tsx";
import { NetworkActions, useWallet } from "../components/Wallet.tsx";
import { explorerAddress, INK, QUOTE_TOKENS, USDG, VERIFIED_CHARITIES, type QuoteSymbol } from "../config/donink.ts";
import { LOGO_TYPES, readLogo } from "../lib/logo.ts";
import { downloadJson, formatDate, load, newId, save, type Draft } from "../lib/storage.ts";
import { validateDraft, type DraftInput, type Errors } from "../lib/validation.ts";

const EMPTY = { id: "", charityId: "", name: "", ticker: "", quote: "ETH" as QuoteSymbol, logo: "" };

function WalletPanel() {
  const { address, isConnected, onInk, openSheet } = useWallet();
  return (
    <section className="wallet-panel" aria-labelledby="wallet-title">
      <h2 id="wallet-title">Wallet</h2>
      {!isConnected || !address ? (
        <>
          <p>Works with MetaMask, Rabby, Ledger and other EVM wallets. Optional for drafts.</p>
          <button type="button" className="btn" onClick={openSheet}>Connect wallet</button>
        </>
      ) : (
        <>
          <p>{onInk ? `Connected to Ink (${INK.chainId}) as` : `On another network. Switch to Ink (${INK.chainId}) to continue as`} <code>{address}</code></p>
          <NetworkActions />
        </>
      )}
    </section>
  );
}

function LaunchPage() {
  const { address } = useWallet();
  const [draft, setDraft] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors<DraftInput>>({});
  const [logoError, setLogoError] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [drafts, setDrafts] = useState(() => load("drafts"));
  const [removed, setRemoved] = useState<Draft | null>(null);
  const { form, requestFocus } = useFocusFirstError(errors);
  const charity = VERIFIED_CHARITIES.find((c) => c.id === draft.charityId);

  const set = (change: Partial<typeof EMPTY>) => {
    setDraft((old) => ({ ...old, ...change }));
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !(key in change))));
    setMessage(null);
  };
  const store = (next: Draft[]) => { const ok = save("drafts", next); if (ok) setDrafts(next); return ok; };

  const pickLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const result = await readLogo(file);
    setLogoError(result.ok ? "" : result.error);
    if (result.ok) set({ logo: result.logo });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateDraft(draft, VERIFIED_CHARITIES);
    if (Object.keys(found).length > 0) {
      requestFocus();
      setErrors(found);
      setMessage({ ok: false, text: "Fix the marked fields, then save again." });
      return;
    }
    const item: Draft = { ...draft, id: draft.id || newId(), name: draft.name.trim(), savedAt: new Date().toISOString(), proposer: address ?? "" };
    if (store([item, ...drafts.filter((d) => d.id !== item.id)])) {
      setDraft((old) => ({ ...old, id: item.id }));
      setMessage({ ok: true, text: `Draft saved in this browser${address ? " with your address" : ""}. Nothing was launched or published.` });
      setRemoved(null);
    } else {
      setMessage({ ok: false, text: "Unable to save in this browser. Allow site storage or free some space, then save again." });
    }
  };

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Campaign launch studio</h1>
        <p className="lede">Draft a token that funds a verified charity. Launching is not open yet.</p>
      </div>
      <form ref={form} onSubmit={submit} noValidate className="columns">
        <div className="steps">
          <WalletPanel />
          <section aria-labelledby="step-1">
            <h2 id="step-1">1. Pick a verified charity</h2>
            <fieldset className="field" aria-describedby={errors.charityId ? "charity-error" : undefined}>
              <legend className="sr-only">Verified charity</legend>
              <div className="choices">
                {VERIFIED_CHARITIES.map((c) => (
                  <label key={c.id} className="choice">
                    <input type="radio" name="charity" value={c.id} checked={draft.charityId === c.id} aria-invalid={Boolean(errors.charityId)} onChange={() => set({ charityId: c.id })} />
                    <span><strong>{c.legalName}</strong><span className="choice-detail">Campaign #{c.campaignNumber}. EIN {c.ein}. {c.status}.</span></span>
                  </label>
                ))}
              </div>
              {errors.charityId && <p className="error" id="charity-error">{errors.charityId}</p>}
            </fieldset>
            <p className="note">Verified 501(c)(3) charities only. A listing is not an endorsement.</p>
          </section>

          <section aria-labelledby="step-2">
            <h2 id="step-2">2. Describe the token</h2>
            <div className="pair">
              <Field id="name" label="Token name" error={errors.name}>
                {(p) => <input {...p} name="token-name" autoComplete="off" maxLength={40} placeholder="Example Rescue" value={draft.name} onChange={(e) => set({ name: e.target.value })} />}
              </Field>
              <Field id="ticker" label="Ticker" error={errors.ticker}>
                {(p) => <input {...p} name="ticker" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={11} placeholder="EXMPL" value={draft.ticker} onChange={(e) => set({ ticker: e.target.value.replace(/^\$/, "").toUpperCase() })} />}
              </Field>
            </div>
            <Field id="logo" label="Logo" optional hint="PNG, JPEG or WebP, up to 5 MB. It is cropped to a square and stays in this browser." error={logoError || undefined}>
              {(p) => <input {...p} type="file" accept={LOGO_TYPES} onChange={pickLogo} />}
            </Field>
            {draft.logo && <button type="button" className="btn btn-small" onClick={() => set({ logo: "" })}>Remove logo</button>}
            <fieldset className="field">
              <legend>Quote token</legend>
              <div className="choices pair">
                {(Object.keys(QUOTE_TOKENS) as QuoteSymbol[]).map((q) => (
                  <label key={q} className="choice">
                    <input type="radio" name="quote" value={q} checked={draft.quote === q} onChange={() => set({ quote: q })} />
                    <span><strong>{q}</strong><span className="choice-detail">{QUOTE_TOKENS[q].note}, {QUOTE_TOKENS[q].decimals} decimals</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="note"><Out href={explorerAddress(USDG)}>View the USDG contract on Ink</Out></p>
          </section>

          <section aria-labelledby="step-3">
            <h2 id="step-3">3. Check the locked fee split</h2>
            <p className="badge"><LockIcon />Signed Launches Only (access = 1)</p>
            <FeeSplit locked />
            <h3>Try a swap volume</h3>
            <Simulator quote={draft.quote} />
          </section>
        </div>

        <aside className="aside preview" aria-labelledby="preview-title">
          <h2 id="preview-title">Your draft</h2>
          <div className="token-card">
            {draft.logo ? <img src={draft.logo} width={72} height={72} alt="Your token logo" /> : <span className="logo-blank">No logo</span>}
            <div><p className="token-name">{draft.name.trim() || "Token name"}</p><p className="muted">{draft.ticker ? `$${draft.ticker}` : "Ticker"} / {draft.quote}</p></div>
          </div>
          <dl className="facts">
            <div><dt>Charity</dt><dd>{charity ? charity.legalName : "None picked yet"}</dd></div>
            <div><dt>Fee split</dt><dd className="num">0.35 / 0.35 / 0.30</dd></div>
            <div><dt>Proposer</dt><dd>{address ? <code>{address}</code> : "No wallet connected"}</dd></div>
          </dl>
          <div className="stack">
            <button type="submit" className="btn btn-primary btn-large">Save draft</button>
            <button type="button" className="btn btn-large" disabled aria-describedby="launch-why">Hookit launch rails pending on Ink - Save Draft Proposal</button>
          </div>
          <p className="note" id="launch-why">Launching opens after Hookit activates its rails on Ink. Until then you can only save drafts.</p>
          <p role="status" className={message && !message.ok ? "error" : "saved"}>{message && <>{message.ok && <CheckIcon />}<span>{message.text}</span></>}</p>

          {(drafts.length > 0 || removed) && (
            <section aria-labelledby="drafts-title">
              <h3 id="drafts-title">Saved drafts</h3>
              <ul className="queue">
                {drafts.map((d) => (
                  <li key={d.id}>
                    <p><strong>{d.name}</strong> <span className="muted">${d.ticker} / {d.quote}. Saved {formatDate(d.savedAt)}</span></p>
                    <div className="actions">
                      <button type="button" className="btn btn-small" aria-label={`Edit draft ${d.name}`} onClick={() => { const { savedAt: _s, proposer: _p, ...rest } = d; setDraft(rest); setErrors({}); setMessage({ ok: true, text: `Editing ${d.name}.` }); }}>Edit</button>
                      <button type="button" className="btn btn-small" aria-label={`Download draft ${d.name}`} onClick={() => downloadJson(`donink-draft-${d.ticker}.json`, d)}>Download</button>
                      <button type="button" className="btn btn-small" aria-label={`Delete draft ${d.name}`} onClick={() => { if (store(drafts.filter((x) => x.id !== d.id))) { setRemoved(d); if (draft.id === d.id) setDraft({ ...draft, id: "" }); } }}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
              <div role="status">{removed && <p className="undo">Deleted {removed.name}. <button type="button" className="btn btn-small" onClick={() => { if (store([removed, ...drafts])) setRemoved(null); }}>Undo</button></p>}</div>
            </section>
          )}
        </aside>
      </form>
    </div>
  );
}

mount("launch", <LaunchPage />);
