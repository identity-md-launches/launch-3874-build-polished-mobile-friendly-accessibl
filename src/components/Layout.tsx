import { StrictMode, useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BANANALABS_LEDGER, DONINK_TOKEN, INK, explorerAddress } from "../config/donink.ts";
import { PAGES, type Page } from "../lib/paths.ts";
import "../styles/site.css";
import { Mark } from "./FoxScene.tsx";
import { CloseIcon, InfoIcon, MenuIcon } from "./Icons.tsx";
import { Out } from "./ui.tsx";
import { ConnectControl, WalletProvider } from "./Wallet.tsx";

const NAV: { page: Page; label: string }[] = [
  { page: "home", label: "Home" },
  { page: "submit", label: "Nominate a charity" },
  { page: "launch", label: "Launch studio" },
  { page: "impact", label: "Impact ledger" },
];

/** Matches the 56rem breakpoint in site.css, where the navigation shows inline and the menu button goes. */
const WIDE = window.matchMedia("(min-width: 56rem)");
const watchWide = (changed: () => void) => { WIDE.addEventListener("change", changed); return () => WIDE.removeEventListener("change", changed); };

function Header({ page }: { page: Page }) {
  const [open, setOpen] = useState(false);
  const wide = useSyncExternalStore(watchWide, () => WIDE.matches);
  // The Tab order follows what is on screen: inline before Connect, or below the button that opens it.
  const nav = (
    <nav id="site-nav" aria-label="Main" className={open ? "open" : ""}>
      <ul>{NAV.map((n) => <li key={n.page}><a href={PAGES[n.page]} aria-current={n.page === page ? "page" : undefined}>{n.label}</a></li>)}</ul>
    </nav>
  );
  return (
    <header className="site-header" onKeyDown={(e) => { if (e.key === "Escape" && open) { setOpen(false); document.getElementById("menu-button")?.focus(); } }}>
      <div className="wrap header-row">
        <a className="brand" href={PAGES.home} aria-label="DONINK home"><Mark /><span>DONINK</span></a>
        {wide && nav}
        <div className="header-actions">
          <ConnectControl />
          <button type="button" id="menu-button" className="icon-btn menu-btn" aria-expanded={open} aria-controls="site-nav" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <CloseIcon /> : <MenuIcon />}</button>
        </div>
        {!wide && nav}
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <p className="legal">Swap fees routed on Donink are not tax-deductible charitable contributions. Community-routed campaigns are unaffiliated unless a signed partnership is displayed. Community tokens carry high risk with zero promise of yield, equity, or return.</p>
        <nav aria-label="Footer"><ul>{NAV.map((n) => <li key={n.page}><a href={PAGES[n.page]}>{n.label}</a></li>)}</ul></nav>
        <ul>
          <li><Out href={explorerAddress(DONINK_TOKEN)}>$DONINK contract</Out></li>
          <li><Out href={explorerAddress(BANANALABS_LEDGER)}>BananaLabs ledger address</Out></li>
          <li><Out href={INK.explorerUrl}>Ink explorer</Out></li>
        </ul>
        <p className="muted">DONINK is a charity fundraiser platform by BananaLabs, on Ink L2 (chain {INK.chainId}).</p>
      </div>
    </footer>
  );
}

/** Every page renders through this: skip link, header, the tax notice, main and footer. */
export function mount(page: Page, content: ReactNode) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <WalletProvider>
        <a className="skip" href="#main">Skip to content</a>
        <Header page={page} />
        <aside className="notice" aria-label="Tax and affiliation notice">
          <p className="wrap"><InfoIcon /><span>Swap fees are not tax-deductible donations. DONINK is not affiliated with or endorsed by any charity unless a signed agreement says so.</span></p>
        </aside>
        <main id="main" tabIndex={-1}>{content}</main>
        <Footer />
      </WalletProvider>
    </StrictMode>,
  );
}
