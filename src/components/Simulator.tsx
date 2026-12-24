import { useState } from "react";
import { QUOTE_TOKENS, type QuoteSymbol } from "../config/donink.ts";
import { formatAmount, numberStyle, parseAmount, splitFee } from "../lib/fees.ts";
import { Field } from "./ui.tsx";

const PRESETS: Record<QuoteSymbol, string[]> = { ETH: ["1", "25", "500"], USDG: ["100", "10,000", "1,000,000"] };

const VISITOR_STYLE = numberStyle(navigator.language);

/** Works out the exact split of one swap volume with integer math. Controlled quote token. */
export function Simulator({ quote }: { quote: QuoteSymbol }) {
  const [text, setText] = useState("100");
  const { decimals } = QUOTE_TOKENS[quote];
  const parsed = parseAmount(text, decimals, quote, VISITOR_STYLE);
  const split = parsed.ok ? splitFee(parsed.units) : null;
  const show = (units: bigint | undefined) => (units === undefined ? "–" : `${formatAmount(units, decimals)} ${quote}`);
  const rows: [string, string, string, bigint | undefined][] = [
    ["split-charity", "Charity vault", "0.35%", split?.charity],
    ["split-banana", "BananaLabs", "0.35%", split?.bananaLabs],
    ["split-hookit", "Hookit", "0.30%", split?.hookit],
  ];
  return (
    <div className="simulator">
      <Field id="volume" label={`Swap volume in ${quote}`} error={parsed.ok ? undefined : parsed.error}>
        {(p) => <input {...p} name="volume" className="num" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <div className="presets" role="group" aria-label="Example volumes">
        {PRESETS[quote].map((v) => <button key={v} type="button" className="btn btn-small num" onClick={() => setText(v.replaceAll(",", ""))}>{v} {quote}</button>)}
      </div>
      <output htmlFor="volume" className="results">
        {rows.map(([key, name, rate, units]) => (
          <span className="result" key={name}><span><i className={`key ${key}`} />{name} <span className="muted">{rate}</span></span><strong className="num">{show(units)}</strong></span>
        ))}
        <span className="result result-total"><span>Total fee <span className="muted">1.00%</span></span><strong className="num">{show(split?.total)}</strong></span>
      </output>
      <p className="note">Hookit’s part is {show(split?.hookitHkt)} to $HKT and {show(split?.hookitProtocol)} to its protocol. Shares round down to the smallest unit of {quote}.</p>
    </div>
  );
}
