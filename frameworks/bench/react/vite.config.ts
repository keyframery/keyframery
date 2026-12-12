import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import fs from "node:fs"
import path from "node:path"
import { defineConfig } from "vite"

/* The React reference bench. Everything resolves from the repo: "@" is src/, so each example imports the real
   Keyframery components, and bare imports (react, @ui-sdk/react, lucide-react) come from the root node_modules. */
const repo = path.resolve(import.meta.dirname, "../../..")

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // Match the registry's per-component fallback to the CSS primitive.
      ...(process.env.KF_ENGINE === "motion"
        ? fs.readdirSync(path.join(repo, "src/components/motion/primitives"))
            .filter((file) => file.endsWith(".tsx"))
            .map((file) => ({
              find: `@/components/primitives/${file.slice(0, -4)}`,
              replacement: path.join(repo, "src/components/motion/primitives", file),
            }))
        : []),
      { find: "@", replacement: path.join(repo, "src") },
    ],
    dedupe: ["react", "react-dom"],
  },
  server: { port: Number(process.env.KF_REACT_BENCH_PORT || 4716), strictPort: true, fs: { allow: [repo] } },
  /* The repo's postcss.config.mjs belongs to the Next.js site; Tailwind runs through the Vite plugin here. */
  css: { postcss: { plugins: [] } },
  clearScreen: false,
})
