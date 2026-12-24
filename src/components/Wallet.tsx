import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useConnect, useConnection, useConnectors, useDisconnect, useSwitchChain, WagmiProvider, type Connector } from "wagmi";
import { INK } from "../config/donink.ts";
import { ADD_INK, hasRecentWallet, wagmiConfig } from "../lib/wagmi.ts";
import { isMobileBrowser, OPEN_IN } from "../lib/open-in.ts";
import { CloseIcon } from "./Icons.tsx";
import { Out } from "./ui.tsx";
import { WALLET_ICONS } from "./wallet-icons.ts";

const queryClient = new QueryClient();
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

/** One plain line for whatever a wallet throws. 4001 is the EIP-1193 code for "user rejected". */
function walletError(error: unknown, action: string): string {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  const code = (error as { code?: number } | null)?.code;
  if (code === 4001 || /reject|denied|cancel/i.test(text)) return `${action} was cancelled in your wallet. You can try again.`;
  if (code === -32002 || /already pending/i.test(text)) return "Your wallet already has a request open. Finish it there, then try again.";
  return `${action} did not finish. Unlock your wallet and try again.`;
}

type Wallet = ReturnType<typeof useWalletState>;
const WalletContext = createContext<Wallet | null>(null);

/** One shared wallet state, so the header, the sheet and the launch studio report the same request. */
export const useWallet = (): Wallet => use(WalletContext)!;

export function WalletProvider({ children }: { children: ReactNode }) {
  const [reconnect] = useState(hasRecentWallet);
  return (
    <WagmiProvider config={wagmiConfig} reconnectOnMount={reconnect}>
      <QueryClientProvider client={queryClient}><SheetHost>{children}</SheetHost></QueryClientProvider>
    </WagmiProvider>
  );
}

function SheetHost({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = useCallback(() => dialog.current?.showModal(), []);
  const close = useCallback(() => dialog.current?.close(), []);
  const wallet = useWalletState(open);
  const { isConnected } = wallet;
  useEffect(() => { if (isConnected) close(); }, [isConnected, close]);
  return (
    <WalletContext value={wallet}>
      {children}
      <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <Sheet close={close} />
      </dialog>
    </WalletContext>
  );
}

function useWalletState(showSheet: () => void) {
  const { address, chainId, isConnected, connector } = useConnection();
  const { mutate: switchChain, reset, isPending: switching, error: switchError } = useSwitchChain();
  const [addNote, setAddNote] = useState("");
  const onInk = isConnected && chainId === INK.chainId;

  /** A sheet opened again starts without the outcome of an earlier request, unless one is still open. */
  const openSheet = () => { if (!switching) { reset(); setAddNote(""); } showSheet(); };
  /** Sends wallet_switchEthereumChain, which wagmi follows with wallet_addEthereumChain if Ink is unknown. */
  const switchToInk = () => { setAddNote(""); switchChain({ chainId: INK.chainId }); };
  const addInk = async () => {
    setAddNote("Check your wallet to add Ink.");
    try {
      const provider = (await connector?.getProvider()) as { request(args: { method: string; params: unknown[] }): Promise<unknown> } | undefined;
      if (!provider) throw new Error("No wallet provider");
      await provider.request({ method: "wallet_addEthereumChain", params: [ADD_INK] });
      setAddNote("Ink is in your wallet.");
    } catch (error) {
      setAddNote(walletError(error, "Adding Ink"));
    }
  };
  const note = addNote || (switchError && !onInk ? walletError(switchError, "Switching to Ink") : "");
  return { address, isConnected, onInk, openSheet, switchToInk, switching, addInk, note };
}

/** The header control: "Connect", then "Switch to Ink" on another network, then the short address. */
export function ConnectControl() {
  const { address, isConnected, onInk, openSheet, switchToInk, switching } = useWallet();
  if (!isConnected || !address) return <button type="button" className="btn" onClick={openSheet}>Connect</button>;
  if (!onInk) return <button type="button" className="btn" onClick={() => { openSheet(); if (!switching) switchToInk(); }}>Switch to Ink</button>;
  return <button type="button" className="btn" onClick={openSheet} aria-label={`Wallet ${short(address)}, open wallet details`}>{short(address)}</button>;
}

/** Network status and actions, used in the sheet and in the launch studio. */
export function NetworkActions() {
  const { onInk, switchToInk, switching, addInk, note } = useWallet();
  return (
    <>
      <div className="actions">
        {!onInk && <button type="button" className="btn btn-primary" onClick={switchToInk} disabled={switching}>{switching ? "Check your wallet…" : "Switch to Ink"}</button>}
        <button type="button" className="btn" onClick={addInk}>Add Ink to wallet</button>
      </div>
      <p role="status" className="note">{note}</p>
    </>
  );
}

function Sheet({ close }: { close: () => void }) {
  const { address, isConnected, onInk } = useWallet();
  const { mutate: disconnect } = useDisconnect();
  return (
    <div className="sheet-body">
      <div className="sheet-head">
        <h2 id="sheet-title">{isConnected ? "Your wallet" : "Connect a wallet"}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={close}><CloseIcon /></button>
      </div>
      {isConnected && address ? (
        <>
          <p className="address"><code>{address}</code></p>
          <p>{onInk ? `Connected to Ink (${INK.chainId}).` : `This wallet is on another network. DONINK runs only on Ink (${INK.chainId}).`}</p>
          <NetworkActions />
          <button type="button" className="btn" onClick={() => { disconnect(); close(); }}>Disconnect</button>
        </>
      ) : <WalletList />}
    </div>
  );
}

function WalletList() {
  const connectors = useConnectors();
  const { mutate: connect, isPending, variables, error } = useConnect();
  const [mobile] = useState(isMobileBrowser);
  const extensions = connectors.filter((c) => c.type === "injected" && c.id !== "injected");
  const generic = connectors.filter((c) => c.id === "injected" && extensions.length === 0 && "ethereum" in window);
  const coinbase = connectors.filter((c) => c.type !== "injected");
  const has = (id: string) => extensions.some((c) => c.id.toLowerCase().includes(id));
  const row = (c: Connector, name: string, icon?: string) => (
    <li key={c.uid}>
      <button type="button" className="wallet-row" disabled={isPending} onClick={() => connect({ connector: c, chainId: INK.chainId })}>
        {icon ? <img src={icon} width={28} height={28} alt="" /> : <span className="wallet-blank" aria-hidden="true" />}
        <span>{name}{isPending && variables?.connector === c ? ": check your wallet…" : ""}</span>
      </button>
    </li>
  );
  return (
    <>
      <ul className="wallet-list">
        {extensions.map((c) => row(c, c.name, c.icon))}
        {generic.map((c) => row(c, "Browser wallet"))}
        {mobile && OPEN_IN.map((w) => (
          <li key={w.id}><a className="wallet-row" href={w.href(location.href)}><img src={WALLET_ICONS[w.id]} width={28} height={28} alt="" /><span>Open in {w.name}</span></a></li>
        ))}
        {!mobile && !has("metamask") && <li><Out className="wallet-row" href="https://metamask.io/download"><img src={WALLET_ICONS.metamask} width={28} height={28} alt="" /><span>Install MetaMask</span></Out></li>}
        {!mobile && !has("rabby") && <li><Out className="wallet-row" href="https://rabby.io/"><img src={WALLET_ICONS.rabby} width={28} height={28} alt="" /><span>Install Rabby</span></Out></li>}
        {coinbase.map((c) => row(c, mobile ? "Coinbase Smart Wallet" : "Coinbase Wallet", WALLET_ICONS.coinbase))}
      </ul>
      <p className="note ledger-note"><img src={WALLET_ICONS.ledger} width={28} height={28} alt="" />
        <span>{mobile ? "Using Rabby or Ledger? Open this page in that app’s own browser." : "Using a Ledger? Pair it with MetaMask or Rabby, then pick that wallet here."}</span></p>
      <p role="status" className="note">{error ? walletError(error, "Connecting") : ""}</p>
    </>
  );
}
