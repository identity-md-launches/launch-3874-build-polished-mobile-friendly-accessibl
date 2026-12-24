/** The always-visible breakdown of the 1.00% swap fee. Never put it behind a disclosure. */
export function FeeSplit({ locked = false }: { locked?: boolean }) {
  return (
    <div className="split">
      <div className="split-bar" aria-hidden="true">
        <span className="split-charity" /><span className="split-banana" /><span className="split-hookit" />
      </div>
      <dl className="split-rows">
        <div>
          <dt><i className="key split-charity" />Verified charity vault</dt>
          <dd><strong>0.35%</strong><p>of swap volume to <code>DoninkCharityVault</code>, which is 100% of Hookit’s max 5,000 bps launchpad cut</p></dd>
        </div>
        <div>
          <dt><i className="key split-banana" />BananaLabs</dt>
          <dd><strong>0.35%</strong><p>of swap volume</p></dd>
        </div>
        <div>
          <dt><i className="key split-hookit" />Hookit</dt>
          <dd><strong>0.30%</strong><p>of swap volume: 0.10% $HKT + 0.20% protocol</p></dd>
        </div>
        <div className="split-total">
          <dt>Total fee</dt>
          <dd><strong>1.00%</strong><p>100% native on-chain with zero custodial forwarding{locked ? ". These shares are locked and cannot be edited" : ""}</p></dd>
        </div>
      </dl>
    </div>
  );
}
