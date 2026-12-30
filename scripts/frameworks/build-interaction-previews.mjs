// Build browser-loadable ESM previews from the same views as the downloads.
// The docs route supplies the scene styles and the public /demo assets.
import fs from "node:fs"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { interactions } from "../../site/lib/interactions.ts"
import { interactionView } from "./interaction-views.mjs"

const root = path.resolve(import.meta.dirname, "../..")
const blocks = process.argv[2] === "--blocks"
const collection = blocks ? "blocks" : "interactions"
const scenes = path.join(root, "src", collection)
const output = path.join(root, "public/r", collection)
const runtime = path.join(output, "runtime")
const requested = process.argv.slice(3)
let entries = interactions
if (blocks) {
  const { blocks: catalog } = await import("../../site/lib/blocks.ts")
  const { buildInteractions } = await import("../build-interactions.mjs")
  entries = requested.length ? catalog.filter(({ slug }) => requested.includes(slug)) : catalog
  if (requested.length && entries.length !== requested.length) throw new Error("Unknown or repeated block slug")
  buildInteractions(path.dirname(output), entries, collection)
  fs.copyFileSync(path.join(import.meta.dirname, "block-preview.html"), path.join(output, "preview.html"))
}
if (!entries.length) throw new Error("No scenes found for " + collection)

const targets = {
  web: {
    entry: `export function mount(target) {
        const view = document.createElement(View)
        target.append(view)
        return () => view.remove()
      }`,
  },
  react: {
    plugin: "@vitejs/plugin-react",
    entry: `import { createRoot } from "react-dom/client"
      export function mount(target) {
        const root = createRoot(target)
        root.render(<View />)
        return () => root.unmount()
      }`,
  },
  vue: {
    plugin: "@vitejs/plugin-vue",
    entry: `import { createApp } from "vue"
      export function mount(target) {
        const app = createApp(View)
        app.mount(target)
        return () => app.unmount()
      }`,
  },
  svelte: {
    plugin: "@sveltejs/vite-plugin-svelte",
    entry: `import { mount as attach, unmount } from "svelte"
      export function mount(target) {
        const instance = attach(View, { target })
        return () => { void unmount(instance) }
      }`,
  },
  solid: {
    plugin: "@solidjs/vite-plugin",
    entry: `import { render } from "@solidjs/web"
      export function mount(target) {
        return render(() => <View />, target)
      }`,
  },
}

for (const [framework, { plugin, entry }] of Object.entries(targets)) {
  const react = framework === "react"
  const app = react ? root : path.join(root, "frameworks/test", framework)
  const packages = ["vite", plugin, `@ui-sdk/${framework}`].filter(Boolean)
  if (!react && packages.some((pkg) => !fs.existsSync(path.join(app, "node_modules", pkg, "package.json")))) {
    // The framework fixtures have their own lockfiles, outside the root install.
    // Never ship selectable demos with missing JS on a clean checkout.
    console.log(`Installing locked preview tools for ${framework}`)
    execFileSync("pnpm", ["install", "--frozen-lockfile", "--prod=false", "--ignore-scripts"], {
      cwd: app, stdio: "inherit",
    })
  }
  const require = createRequire(path.join(app, "package.json"))
  const load = (name) => import(pathToFileURL(require.resolve(name)).href)
  const { build, rolldownVersion } = await load("vite")
  const compiler = plugin && await load(plugin)
  const extension = react || framework === "solid" ? "tsx" : framework === "web" ? "ts" : framework
  const inputs = {}
  const files = new Map()
  for (const { slug } of entries) {
    const dir = path.join(scenes, slug)
    const view = interactionView(path.join(dir, "index.tsx"), framework)
      .replace(/^["']use client["'];?\s*/, "")
      .replace(/^import ["']\.\/style\.css["'];?$/m, "")
    const core = fs.readFileSync(path.join(dir, "core.ts"), "utf8")
    const motionCore = core.replace(/from ["'](\.\.\/(?:\.\.\/interactions\/)?)engine["']/, 'from "$1motion"')
    const animated = view.replace(/from ["']\.\/core["']/, 'from "./core-motion.ts"')
    if (core === motionCore || view === animated) throw new Error(`Missing engine or core import in ${slug} (${framework})`)
    files.set(path.join(dir, "core-motion.ts"), motionCore)

    // Next renders the CSS version of React itself. Keep Motion out of every
    // CSS entry's module graph by resolving its driver at build time.
    function add(suffix, source) {
      const name = `preview${suffix}.${extension}`
      const mount = path.join(dir, `mount${suffix}.${extension === "tsx" ? "tsx" : "ts"}`)
      inputs[slug + suffix] = mount
      const inspector = blocks ? 'export { createAgent } from "@ui-sdk/core/agent"\nexport { elementOf } from "@ui-sdk/core/observe"' : ""
      files.set(mount, `import View from "./${name}"\n${entry}\n${inspector}`)
      files.set(path.join(dir, name), source)
    }
    if (blocks || !react) add("", view)
    // Previews can swap engines within the same document. The installed
    // versions instead share one tag because the installer selects one engine.
    add("-motion", framework === "web"
      ? animated.replace(`const tag = "kf-${slug}"`, `const tag = "kf-${slug}-motion"`)
      : animated)
  }

  // Resolve the generated files in memory beside the real core.ts. A normal
  // file extension lets each framework's own Vite plugin compile the view.
  const views = {
    name: "keyframery-interaction-views",
    enforce: "pre",
    resolveId(id, importer) {
      if (framework === "web" && id === "./view") return path.join(import.meta.dirname, "scene-web.ts")
      const file = importer && id.startsWith(".") ? path.resolve(path.dirname(importer), id) : id
      if (files.has(file)) return file
    },
    load: (id) => files.get(id),
  }
  const outDir = path.join(runtime, framework)
  await build({
    root: app,
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    plugins: [views, compiler && (compiler.svelte ?? compiler.default)()],
    resolve: { dedupe: ["@ui-sdk/core", `@ui-sdk/${framework}`, "vue", "svelte", "solid-js", "@solidjs/web"] },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir,
      emptyOutDir: !requested.length,
      lib: { entry: inputs, formats: ["es"], fileName: (_, name) => `${name}.js` },
      [rolldownVersion ? "rolldownOptions" : "rollupOptions"]: { output: { chunkFileNames: "chunks/[name]-[hash].js" } },
    },
  })
  console.log(`Built ${Object.keys(inputs).length} ${framework} ${collection} previews in ${path.relative(root, outDir)}`)
}
