import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local-first: served from Aroma Brain. No external calls baked into the build.
// Dev-only: proxy /api to the local backend so the frontend reaches live intake
// without VITE_HUB_API. Production still serves the built SPA from Aroma Brain
// (same origin), so this proxy affects `vite dev` only, never the build output.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: { "/api": { target: "http://127.0.0.1:8081", changeOrigin: true } },
  },
});
