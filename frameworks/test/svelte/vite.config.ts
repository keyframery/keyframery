import { svelte } from "@sveltejs/vite-plugin-svelte"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [svelte(), tailwindcss()],
  publicDir: path.resolve(import.meta.dirname, "../../../public"),
  resolve: {
    alias: { "$lib": path.resolve(import.meta.dirname, "src/lib") },
    // Calendar examples also run from the separate framework bench directory.
    dedupe: ["@ui-sdk/svelte", "@ui-sdk/core"],
  },
  server: { fs: { allow: [path.resolve(import.meta.dirname, "../../..")] } },
  css: { postcss: { plugins: [] } },
})
