import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Test-only config (kept separate from vite.config.ts so the app build is
// undisturbed). Deterministic, offline: components are driven by injected
// fetchers/fixtures — no live backend, no worker, no network.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    globals: false,
    css: false,
  },
});
