import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base and one HTML file per page: the export runs at a domain root, an ENS name or an
// IPFS gateway subpath without any server-side routing.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 700,
    rollupOptions: { input: { home: "index.html", submit: "submit/index.html", launch: "launch/index.html", impact: "impact/index.html" } },
  },
});
