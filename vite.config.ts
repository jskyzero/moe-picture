import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  root: "src-frontend",
  publicDir: "../assets",
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  build: {
    outDir: "../build/web",
    emptyOutDir: true,
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-backend/**", "**/build/**"],
    },
  },
});
