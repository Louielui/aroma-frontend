import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local-first: served from Aroma Brain. No external calls baked into the build.
export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5173 },
});
