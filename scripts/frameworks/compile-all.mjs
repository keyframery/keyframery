#!/usr/bin/env node
/* Builds every Vue component, the Svelte library, and every generated Solid component
   with Vite. It writes an entry importing each component index and builds into a throwaway folder. */
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath, pathToFileURL } from "node:url"

import { syncSvelte, syncVue } from "./sync-test.mjs"
import { svelteSlugs } from "./svelte-slugs.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const fwDir = path.join(root, "frameworks")
const slugs = fs.readdirSync(path.join(fwDir, "classes")).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map((f) => f.slice(0, -5))
const args = process.argv.slice(2)
const slugFlag = args.indexOf("--slugs")
const only = slugFlag < 0 ? args : args.slice(0, slugFlag)
const selectedSlugs = slugFlag < 0 ? svelteSlugs : args.slice(slugFlag + 1)
const results = {}

for (const fw of only.length ? only : ["vue", "svelte", "solid"]) {
  const app = path.join(fwDir, "test", fw)
  const all = path.join(app, ".all")
  fs.rmSync(all, { recursive: true, force: true })
  fs.mkdirSync(all, { recursive: true })
  let list = slugs
  let spec = (s) => `./${s}`
  if (fw === "vue") {
    /* Vue: every component in frameworks/vue (generated and overrides), in the install layout the test
       app uses (src/components/keyframery/<slug>, src/lib), imported the way a user's project does. */
    syncVue()
    list = fs.readdirSync(path.join(fwDir, "vue")).filter((s) => s !== "_lib" && s !== "core" && fs.existsSync(path.join(fwDir, "vue", s, "index.ts")))
    spec = (s) => `@/components/keyframery/${s}`
  } else if (fw === "solid") {
    for (const s of slugs) fs.copyFileSync(path.join(fwDir, "solid", s + ".tsx"), path.join(all, s + ".tsx"))
    fs.cpSync(path.join(fwDir, "solid/lib"), path.join(all, "lib"), { recursive: true })
  } else if (fw === "svelte") {
    list = selectedSlugs
    syncSvelte(undefined, list)
    spec = (s) => `$lib/components/keyframery/${s}`
  }
  const ext = fw === "solid" ? "tsx" : "ts"
  const entry = path.join(all, `entry.${ext}`)
  fs.writeFileSync(entry, list.map((s, i) => `import * as c${i} from "${spec(s)}"`).join("\n") + `\nexport default [${list.map((_, i) => `c${i}`).join(", ")}]\n`)
  const require = createRequire(path.join(app, "package.json"))
  const { build } = await import(pathToFileURL(require.resolve("vite")).href)
  const t0 = Date.now()
  try {
    const warnings = []
    await build({
      root: app,
      configFile: path.join(app, "vite.config.ts"),
      logLevel: "silent",
      build: { outDir: path.join(all, "dist"), emptyOutDir: true, lib: { entry, formats: ["es"], fileName: "all" }, rollupOptions: { external: [/^@ui-sdk\//, /^@lucide\//, /^vue$/, /^svelte/, /^solid-js/, /^@solidjs\//, "tailwind-merge"], onwarn: (w) => warnings.push(w.message) } },
    })
    results[fw] = { ok: true, components: list.length, warnings: warnings.slice(0, 20), seconds: (Date.now() - t0) / 1000 }
  } catch (e) {
    results[fw] = { ok: false, error: String(e.message ?? e).slice(0, 2000) }
  }
  if (results[fw].ok) results[fw].bundleKB = Math.round(fs.statSync(path.join(all, "dist", "all.js")).size / 1024)
  if (!process.env.KEEP) fs.rmSync(all, { recursive: true, force: true })
  console.log(fw, JSON.stringify(results[fw], null, 2))
}
