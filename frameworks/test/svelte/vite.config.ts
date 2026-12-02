import { svelte } from "@sveltejs/vite-plugin-svelte"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [svelte(), tailwindcss()],
  resolve: { alias: { "$lib": path.resolve(import.meta.dirname, "src/lib") } },
  server: { fs: { allow: [path.resolve(import.meta.dirname, "../../..")] } },
  css: { postcss: { plugins: [] } },
})
