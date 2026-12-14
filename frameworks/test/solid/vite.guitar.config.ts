import solid from "@solidjs/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { defineConfig } from "vite"

const root = path.resolve(import.meta.dirname, "../../..")
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: false,
  plugins: [solid(), tailwindcss()],
  css: { postcss: { plugins: [] } },
  resolve: {
    alias: { "@": path.join(root, "src") },
    dedupe: ["@ui-sdk/core", "@ui-sdk/solid", "solid-js", "@solidjs/web", "tailwind-merge"],
  },
  build: {
    outDir: path.join(root, "packages/labs/dist/web/solid"),
    emptyOutDir: true,
    rollupOptions: { input: path.resolve(import.meta.dirname, "guitar.html") },
  },
})
