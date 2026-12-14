import solid from "@solidjs/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [solid(), tailwindcss()],
  resolve: {
    alias: { "@/components/keyframery": path.resolve(import.meta.dirname, "../../solid"), "@": path.resolve(import.meta.dirname, "../../../src") },
    dedupe: ["solid-js", "@solidjs/web", "@ui-sdk/solid", "@ui-sdk/core", "tailwind-merge"],
  },
  css: { postcss: { plugins: [] } },
  optimizeDeps: { entries: ["index.html"], exclude: ["@ui-sdk/core"] },
  server: { hmr: process.env.KF_PARITY ? false : undefined, fs: { allow: [path.resolve(import.meta.dirname, "../../..")] } },
})
