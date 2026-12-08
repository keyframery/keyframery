import react from "@vitejs/plugin-react"
import fs from "node:fs"
import path from "node:path"
import { defineConfig, type Plugin } from "vite"

/* KF_ENGINE=motion runs the lab on the Motion engine: a component whose Motion primitive exists
   (src/components/motion/primitives/<slug>.tsx) loads it in place of the CSS one, the same swap
   the <slug>-motion registry items make in a project. */
function motionEngine(): Plugin {
  return {
    name: "kf-motion-engine",
    enforce: "pre",
    resolveId(source) {
      /* Vite's @ alias runs first, so match the resolved path as well as the alias. */
      const match = /(?:^@|\/src)\/components\/primitives\/([a-z-]+)(?:\.tsx)?$/.exec(source)
      if (!match) return null
      const file = path.resolve(__dirname, "src/components/motion/primitives", `${match[1]}.tsx`)
      return fs.existsSync(file) ? file : null
    },
  }
}

// Tailwind runs through postcss.config.mjs, which the Next.js site shares.
export default defineConfig({
  plugins: [...(process.env.KF_ENGINE === "motion" ? [motionEngine()] : []), react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
})
