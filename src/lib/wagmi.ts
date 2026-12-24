import { createConfig, http } from "wagmi";
import { coinbaseWallet } from "wagmi/connectors/coinbaseWallet";
import { injected } from "wagmi/connectors/injected";
import { INK } from "../config/donink.ts";
import { inkChain } from "./ink.ts";

export const wagmiConfig = createConfig({
  chains: [inkChain],
  // EIP-6963: MetaMask, Rabby, Ledger and other extensions each appear under their own name.
  multiInjectedProviderDiscovery: true,
  connectors: [injected(), coinbaseWallet({ appName: "DONINK", preference: { options: "all", telemetry: false } })],
  transports: { [inkChain.id]: http(INK.rpcUrl) },
});

/** Only a returning visitor reconnects, so nobody else downloads a wallet SDK to read the page. */
export const hasRecentWallet = () => {
  try {
    return localStorage.getItem("wagmi.recentConnectorId") !== null;
  } catch {
    return false;
  }
};

/** Parameters for wallet_addEthereumChain, from the same config as everything else. */
export const ADD_INK = {
  chainId: `0x${INK.chainId.toString(16)}`,
  chainName: INK.name,
  nativeCurrency: INK.nativeCurrency,
  rpcUrls: [INK.rpcUrl],
  blockExplorerUrls: [INK.explorerUrl],
};
