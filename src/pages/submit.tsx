import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckIcon } from "../components/Icons.tsx";
import { mount } from "../components/Layout.tsx";
import { Field, focusInView, Out, useFocusFirstError } from "../components/ui.tsx";
import { LINKS, VERIFIED_CHARITIES } from "../config/donink.ts";
import { downloadJson, formatDate, newId, put, remove, useSaved, type Nomination } from "../lib/storage.ts";
import { formatEin, parseWebsite, parseXHandle, STORY_MAX, validateNomination, type Errors, type NominationInput, type Payout } from "../lib/validation.ts";

const EMPTY: NominationInput = { legalName: "", ein: "", website: "", payout: "", inkWallet: "", xHandle: "", story: "", contact: "", consent: false };

const PAYOUTS: { value: Payout; title: string; detail: string }[] = [
  { value: "endaoment", title: "Endaoment DAF by EIN (recommended)", detail: "A donor-advised fund pays by EIN. No wallet needed." },
  { value: "ink-wallet", title: "Direct Ink wallet", detail: "Requires .org verification: the charity confirms the address from its official .org domain." },
  { value: "x-profile", title: "Official X profile", detail: "Requires an X handle linked from the charity’s official .org website." },
];
const payoutTitle = (p: Payout) => PAYOUTS.find((x) => x.value === p)?.title ?? "Unknown";

function NominationForm({ onSave }: { onSave: (n: Nomination) => Promise<boolean> }) {
  const [input, setInput] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors<NominationInput>>({});
  const [storageFailed, setStorageFailed] = useState(false);
  const saving = useRef(false);
  const { form, requestFocus } = useFocusFirstError(errors);

  const set = <K extends keyof NominationInput>(key: K, value: NominationInput[K]) => {
    setInput((old) => ({ ...old, [key]: value }));
    if (errors[key]) setErrors((old) => ({ ...old, [key]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving.current) return;
    const found = validateNomination(input);
    setStorageFailed(false);
    if (Object.keys(found).length > 0) {
      requestFocus();
      setErrors(found);
      return;
    }
    saving.current = true;
    const saved = await onSave({
      id: newId(), savedAt: new Date().toISOString(), legalName: input.legalName.trim(), ein: formatEin(input.ein),
      website: parseWebsite(input.website)!.href, payout: input.payout as Payout,
      inkWallet: input.payout === "ink-wallet" ? input.inkWallet.trim() : "", xHandle: parseXHandle(input.xHandle) ?? "",
      story: input.story.trim(), contact: input.contact.trim(),
    });
    saving.current = false;
    if (!saved) setStorageFailed(true);
  };
  const count = Object.values(errors).filter(Boolean).length;

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <Field id="legalName" label="Organization legal name" error={errors.legalName}>
        {(p) => <input {...p} name="organization" autoComplete="off" required value={input.legalName} onChange={(e) => set("legalName", e.target.value)} />}
      </Field>
      <Field id="ein" label="IRS 501(c)(3) EIN" hint="Nine digits in the form XX-XXXXXXX." error={errors.ein}>
        {(p) => <input {...p} name="ein" className="input-short num" inputMode="numeric" autoComplete="off" placeholder="12-3456789" required value={input.ein} onChange={(e) => set("ein", e.target.value)} onBlur={() => setInput((old) => ({ ...old, ein: formatEin(old.ein) }))} />}
      </Field>
      <Field id="website" label="Official website URL" error={errors.website}>
        {(p) => <input {...p} name="website" type="url" inputMode="url" autoComplete="off" placeholder="https://www.example.org" required value={input.website} onChange={(e) => set("website", e.target.value)} />}
      </Field>

      <fieldset className="field" aria-describedby={errors.payout ? "payout-error" : undefined}>
        <legend>Payout preference</legend>
        <div className="choices">
          {PAYOUTS.map((option) => (
            <label key={option.value} className="choice">
              <input type="radio" name="payout" value={option.value} checked={input.payout === option.value} aria-invalid={Boolean(errors.payout)} onChange={() => set("payout", option.value)} />
              <span><strong>{option.title}</strong><span className="choice-detail">{option.detail}</span></span>
            </label>
          ))}
        </div>
        {errors.payout && <p className="error" id="payout-error">{errors.payout}</p>}
      </fieldset>

      {input.payout === "ink-wallet" && (
        <Field id="inkWallet" label="Charity’s Ink wallet address" hint="No funds are ever sent to an address that the charity has not confirmed from its .org domain." error={errors.inkWallet}>
          {(p) => <input {...p} name="ink-wallet" className="mono" autoComplete="off" spellCheck={false} placeholder="0x…" value={input.inkWallet} onChange={(e) => set("inkWallet", e.target.value)} />}
        </Field>
      )}

      <Field id="xHandle" label="Official X handle" optional={input.payout !== "x-profile"} hint="It must be linked from the charity’s official website. Lookalike handles are rejected." error={errors.xHandle}>
        {(p) => <input {...p} name="x-handle" className="input-short" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="@example" value={input.xHandle} onChange={(e) => set("xHandle", e.target.value)} />}
      </Field>
      <Field id="story" label="Campaign story" hint={`What would the funds help with? Up to ${STORY_MAX} characters.`} error={errors.story}>
        {(p) => <textarea {...p} name="story" rows={5} required value={input.story} onChange={(e) => set("story", e.target.value)} />}
      </Field>
      <Field id="contact" label="Your contact" optional hint="An email or handle, so BananaLabs can ask a question. It is saved with the nomination." error={errors.contact}>
        {(p) => <input {...p} name="contact" autoComplete="email" placeholder="name@example.com" value={input.contact} onChange={(e) => set("contact", e.target.value)} />}
      </Field>

      <div className="field">
        <label className="choice">
          <input type="checkbox" name="consent" required checked={input.consent} aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? "consent-error" : undefined} onChange={(e) => set("consent", e.target.checked)} />
          <span>I understand that a nomination does not imply endorsement, and that every charity must pass 501(c)(3) verification.</span>
        </label>
        {errors.consent && <p className="error" id="consent-error">{errors.consent}</p>}
      </div>

      <button type="submit" className="btn btn-primary btn-large">Save nomination</button>
      <p role="status" className="form-status">{count > 0 ? (count === 1 ? "1 field needs attention." : `${count} fields need attention.`) : ""}</p>
      {storageFailed && <p role="alert" className="error">Unable to save in this browser. Allow site storage or leave private browsing, then save again. Your answers are still in the form.</p>}
    </form>
  );
}

function Confirmation({ item, onAgain }: { item: Nomination; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { focusInView(heading.current); }, []);
  return (
    <div className="confirmation">
      <h2 ref={heading} tabIndex={-1}><CheckIcon />Saved locally for BananaLabs review</h2>
      <p>Nothing is published automatically. The nomination for {item.legalName} ({item.ein}) is stored only in this browser.</p>
      <p>This site has no server, so BananaLabs cannot see it until you send them the file.</p>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={() => downloadJson(`donink-nomination-${item.ein}.json`, item)}>Download nomination file</button>
        <button type="button" className="btn" onClick={onAgain}>Nominate another charity</button>
      </div>
    </div>
  );
}

function SubmitPage() {
  const [items, commit] = useSaved("nominations");
  const [saved, setSaved] = useState<Nomination | null>(null);
  const [removed, setRemoved] = useState<Nomination | null>(null);

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Nominate a charity</h1>
        <p className="lede">Which 501(c)(3) should a future campaign fund?</p>
      </div>
      <div className="columns">
        <div>
          {saved
            ? <Confirmation item={saved} onAgain={() => setSaved(null)} />
            : <NominationForm onSave={async (n) => { const ok = await commit(put(n)); if (ok) { setSaved(n); setRemoved(null); } return ok; }} />}
        </div>
        <section className="aside" aria-labelledby="queue-title">
          <h2 id="queue-title">Review queue</h2>
          <ul className="queue">
            {VERIFIED_CHARITIES.map((c) => (
              <li key={c.id}>
                <h3>Campaign #{c.campaignNumber}: The Aark</h3>
                <p>{c.legalName}</p>
                <p className="muted">EIN {c.ein}. Reference entry.</p>
                <p className="status status-ok"><CheckIcon /><span>{c.status}</span></p>
                <div className="link-row"><Out href={LINKS.aark}>Visit aark.org</Out><Out href={LINKS.aarkEndaoment}>View on Endaoment</Out></div>
              </li>
            ))}
            {items.map((n) => (
              <li key={n.id}>
                <h3>{n.legalName}</h3>
                <p className="muted">EIN {n.ein}. {payoutTitle(n.payout)}. Saved {formatDate(n.savedAt)}.</p>
                <p className="status"><span>Saved in this browser only, not verified</span></p>
                <div className="actions">
                  <button type="button" className="btn btn-small" aria-label={`Download the nomination for ${n.legalName}`} onClick={() => downloadJson(`donink-nomination-${n.ein}.json`, n)}>Download</button>
                  <button type="button" className="btn btn-small" aria-label={`Delete the nomination for ${n.legalName}`} onClick={async () => { if (await commit(remove(n.id))) setRemoved(n); }}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <div role="status">{removed && <p className="undo">Deleted {removed.legalName}. <button type="button" className="btn btn-small" onClick={async () => { if (await commit(put(removed))) setRemoved(null); }}>Undo</button></p>}</div>
        </section>
      </div>
    </div>
  );
}

mount("submit", <SubmitPage />);
