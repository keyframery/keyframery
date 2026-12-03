import { svelte } from "@sveltejs/vite-plugin-svelte"
import tailwindcss from "@tailwindcss/vite"
import path from "node:path"
import { defineConfig } from "vite"

const repo = path.resolve(import.meta.dirname, "../../..")
const components = path.join(repo, "frameworks/svelte")

export default defineConfig({
  root: import.meta.dirname,
  plugins: [svelte(), tailwindcss()],
  resolve: {
    alias: [
      { find: "$lib/components/keyframery", replacement: components },
      { find: "$lib", replacement: path.join(components, "_lib") },
    ],
    dedupe: ["svelte", "@ui-sdk/svelte", "@ui-sdk/core", "tailwind-merge", "clsx", "@lucide/svelte"],
  },
  server: { port: Number(process.env.KF_SVELTE_BENCH_PORT || 4717), strictPort: true, fs: { allow: [repo] } },
  css: { postcss: { plugins: [] } },
  clearScreen: false,
})
