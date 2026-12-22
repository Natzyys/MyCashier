import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  publicDir: "public",
  define: { __BROWSER_STORAGE__: JSON.stringify(process.env.VITE_BROWSER_STORAGE === "1") },
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
  build: {
    rollupOptions: {
      output: {
        entryFileNames: "app.js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "style[extname]",
      },
    },
  },
});
