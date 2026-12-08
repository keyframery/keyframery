#!/usr/bin/env node
/* Copies the generated files into the test apps in their respective install layouts.
   Pass "svelte" to sync only the Svelte test app. */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { svelteSlugs } from "./svelte-slugs.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const fw = path.join(root, "frameworks")
export const testSlugs = ["tabs", "switch", "popover", "accordion", "checkbox", "select", "dialog", "segmented-control"]

/* Vue: every component in the install layout (src/components/keyframery/<slug>, .../core, src/lib),
   so the demos import "@/components/keyframery/<slug>" like a user's project. */
export function syncVue() {
  const app = path.join(fw, "test/vue/src")
  const dest = path.join(app, "components/keyframery")
  fs.rmSync(dest, { recursive: true, force: true })
  fs.rmSync(path.join(app, "kf"), { recursive: true, force: true })
  for (const s of fs.readdirSync(path.join(fw, "vue"))) {
    if (s === "_lib" || !fs.statSync(path.join(fw, "vue", s)).isDirectory()) continue
    fs.cpSync(path.join(fw, "vue", s), path.join(dest, s), { recursive: true })
  }
  fs.rmSync(path.join(app, "lib"), { recursive: true, force: true })
  fs.cpSync(path.join(fw, "vue/_lib"), path.join(app, "lib"), { recursive: true })
  /* The examples the bench converted from src/examples (frameworks/bench/examples/vue, read only), so
     #/<slug>/<example> here renders the same example as the React bench's #/<slug>/<example>. */
  const examples = path.join(fw, "bench/examples/vue")
  fs.rmSync(path.join(app, "examples"), { recursive: true, force: true })
  if (fs.existsSync(examples))
    for (const s of fs.readdirSync(examples)) if (fs.statSync(path.join(examples, s)).isDirectory()) fs.cpSync(path.join(examples, s), path.join(app, "examples", s), { recursive: true })
  /* frameworks/test/vue/fixes/<slug>/<example>.vue: corrected ports of examples the bench converted
     wrongly (toast: useState(() => createToaster()) became ref(() => createToaster())). */
  const fixes = path.join(fw, "test/vue/fixes")
  if (fs.existsSync(fixes)) fs.cpSync(fixes, path.join(app, "examples"), { recursive: true })
}

/* src/lib is $lib in both the Vite test app and the SvelteKit test install. */
export function syncSvelte(app = path.join(fw, "test/svelte/src"), slugs = svelteSlugs) {
  const source = path.join(fw, "svelte")
  const parts = [...slugs, "core"]
  for (const name of [...parts, "_lib"]) {
    if (!fs.existsSync(path.join(source, name))) throw new Error(`Missing Svelte output: ${name}. Run generate.mjs first.`)
  }
  const lib = path.join(app, "lib")
  const dest = path.join(lib, "components/keyframery")
  fs.rmSync(dest, { recursive: true, force: true })
  fs.rmSync(path.join(app, "kf"), { recursive: true, force: true })
  for (const name of parts) {
    fs.cpSync(path.join(source, name), path.join(dest, name), { recursive: true })
  }
  fs.cpSync(path.join(source, "_lib"), lib, { recursive: true })
  if (slugs.includes("rich-text-editor")) {
    const examples = path.join(lib, "examples/rich-text-editor")
    fs.mkdirSync(examples, { recursive: true })
    for (const name of ["01-document.svelte", "02-comment-composer.svelte"]) {
      fs.copyFileSync(path.join(fw, "bench/examples/svelte/rich-text-editor", name), path.join(examples, name))
    }
  }
}

/* Keyframery 4.0: lays the Motion engine's components (frameworks/{vue,svelte}-motion) over the CSS ones
   in both test apps, the way a `<slug>-motion` install replaces the files at the same paths. */
export function syncMotion() {
  const targets = [
    ["vue-motion", path.join(fw, "test/vue/src/components/keyframery"), path.join(fw, "test/vue/src/lib")],
    ["svelte-motion", path.join(fw, "test/svelte/src/lib/components/keyframery"), path.join(fw, "test/svelte/src/lib")],
  ]
  const done = []
  for (const [port, dest, lib] of targets) {
    const source = path.join(fw, port)
    if (!fs.existsSync(source)) continue
    for (const name of fs.readdirSync(source)) {
      if (name === "_lib") fs.cpSync(path.join(source, name), lib, { recursive: true })
      else {
        if (name !== "core") fs.rmSync(path.join(dest, name), { recursive: true, force: true })
        fs.cpSync(path.join(source, name), path.join(dest, name), { recursive: true })
        if (name !== "core") done.push(`${port}/${name}`)
      }
    }
  }
  return done
}

export function sync() {
  syncVue()
  syncSvelte()
  const sdest = path.join(fw, "test/solid/src/kf")
  fs.rmSync(sdest, { recursive: true, force: true })
  fs.mkdirSync(sdest, { recursive: true })
  for (const s of testSlugs) fs.copyFileSync(path.join(fw, "solid", s + ".tsx"), path.join(sdest, s + ".tsx"))
  fs.cpSync(path.join(fw, "solid/lib"), path.join(sdest, "lib"), { recursive: true })
  fs.copyFileSync(path.join(fw, "solid/keyframery.css"), path.join(sdest, "keyframery.css"))
  fs.mkdirSync(path.join(fw, "test/web/src"), { recursive: true })
  fs.copyFileSync(path.join(fw, "web/keyframery.css"), path.join(fw, "test/web/src/keyframery.css"))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "motion") {
    console.log(`Motion engine laid over the test apps: ${syncMotion().join(" ")}`)
  } else if (process.argv[2] === "svelte") {
    const slugs = process.argv.slice(3)
    syncSvelte(undefined, slugs.length ? slugs : svelteSlugs)
    console.log(`synced ${slugs.length || svelteSlugs.length} Svelte components into frameworks/test/svelte/src/lib`)
  } else {
    sync()
    console.log("synced generated files into frameworks/test/*/src")
  }
}
