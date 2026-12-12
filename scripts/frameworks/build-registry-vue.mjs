// Builds the Vue registry: one shadcn-vue item per component at https://keyframery.com/r/vue/<slug>.json.
//
//   node scripts/frameworks/build-registry-vue.mjs [outDir]   (default outDir: public/r/vue)
//   KF_VUE_BASE=http://localhost:4720/r/vue node …             (base URL for dependencies, for local install tests)
//
// Source: frameworks/vue/<slug>/ (what the parity bench proves against React), frameworks/vue/core/*-core.ts and
// frameworks/vue/_lib/keyframery.ts. The motion item carries the same CSS as React's (public/r/motion.json), so
// run scripts/build-registry.mjs first. Users install with
//   npx shadcn-vue@latest add https://keyframery.com/r/vue/<slug>.json
// and every file lands under their components alias, in components/keyframery/<slug>/ and
// components/keyframery/core/, with lib/keyframery.ts under their lib alias. cn comes from the lib/utils.ts
// that `shadcn-vue init` writes, so it isn't shipped.
//
// Dependencies are full URLs, so an install works with or without a @keyframery namespace in components.json.
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "../..")
const outDir = path.resolve(root, process.argv[2] ?? "public/r/vue")
const BASE = (process.env.KF_VUE_BASE ?? "https://keyframery.com/r/vue").replace(/\/$/, "")
const vueDir = path.join(root, "frameworks/vue")
const read = (f) => fs.readFileSync(f, "utf8")
const SCHEMA = "https://shadcn-vue.com/schema/registry-item.json"

const testPkg = JSON.parse(read(path.join(root, "frameworks/test/vue/package.json")))
const allDeps = { ...testPkg.dependencies, ...testPkg.devDependencies }
const sharedDeps = JSON.parse(read(path.join(root, "package.json"))).dependencies
const pin = (name) => {
  if (name.startsWith("@ui-sdk/") && allDeps[name]) return `${name}@${allDeps[name].replace(/^[\^~]/, "")}`
  if (name.startsWith("@tiptap/") || name === "shiki") return `${name}@${sharedDeps[name]}`
  return name
}

const content = JSON.parse(read(path.join(root, "content/components.json")))
const describe = (slug) => (typeof content[slug] === "string" ? content[slug] : content[slug]?.description ?? "")

const slugs = fs
  .readdirSync(vueDir)
  .filter((d) => !d.startsWith("_") && d !== "core" && fs.statSync(path.join(vueDir, d)).isDirectory())
  .sort()

/* Bare package names a file imports (vue and our own aliases left out). */
const importsOf = (code) =>
  [...code.matchAll(/^\s*(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?["']([^"'.][^"']*)["']/gm)].map((m) => m[1])
const pkgName = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0])

/* Core files a piece of code needs, following core-to-core imports. */
function coresOf(code, seen = new Set()) {
  for (const m of code.matchAll(/["'](?:@\/components\/keyframery\/core\/|\.\/)([\w-]+-core)["']/g)) {
    const name = m[1]
    if (seen.has(name)) continue
    const file = path.join(vueDir, "core", `${name}.ts`)
    if (!fs.existsSync(file)) continue
    seen.add(name)
    coresOf(read(file), seen)
  }
  return seen
}

fs.mkdirSync(outDir, { recursive: true })
const problems = []

/* One item from a component folder: frameworks/vue/<slug> (CSS engine) or frameworks/vue-motion/<slug>
   (Keyframery 4.0, Motion engine: same files at the same paths, plus the motion-engine item). */
function componentItem(slug, dir, motionEngine = false) {
  const files = fs.readdirSync(dir).filter((f) => /\.(vue|ts|css)$/.test(f)).sort()
  const code = files.map((f) => read(path.join(dir, f))).join("\n")
  const npm = new Set(["@ui-sdk/vue", "@ui-sdk/core"].map(pin))
  const reg = new Set([`${BASE}/motion.json`, "utils", ...(motionEngine ? [`${BASE}/motion-engine.json`] : [])])
  for (const spec of importsOf(code)) {
    if (spec === "vue" || spec.startsWith("@/")) continue
    npm.add(pin(pkgName(spec)))
  }
  for (const m of code.matchAll(/["']@\/components\/keyframery\/([\w-]+)["']/g))
    if (m[1] !== slug && m[1] !== "core") {
      if (!slugs.includes(m[1])) problems.push(`${slug} imports missing component ${m[1]}`)
      reg.add(`${BASE}/${m[1]}${motionEngine ? "-motion" : ""}.json`)
    }
  const cores = [...coresOf(code)].sort()
  for (const c of cores) for (const spec of importsOf(read(path.join(vueDir, "core", `${c}.ts`))))
    if (!spec.startsWith("@/") && spec !== "vue") npm.add(pin(pkgName(spec)))
  const name = motionEngine ? `${slug}-motion` : slug
  const title = slug.replace(/(^|-)(\w)/g, (_, s, c) => (s ? " " : "") + c.toUpperCase())
  const item = {
    $schema: SCHEMA,
    name,
    type: "registry:component",
    title: motionEngine ? `${title} (Motion)` : title,
    description: motionEngine ? `${describe(slug)} Includes Motion (motion.dev) for supported effects.` : describe(slug),
    dependencies: [...npm].sort(),
    registryDependencies: [...reg],
    files: [
      ...files.map((f) => ({ path: `registry/components/keyframery/${slug}/${f}`, type: "registry:component", content: read(path.join(dir, f)) })),
      ...cores.map((c) => ({ path: `registry/components/keyframery/core/${c}.ts`, type: "registry:component", content: read(path.join(vueDir, "core", `${c}.ts`)) })),
    ],
  }
  fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(item, null, 2) + "\n")
}
for (const slug of slugs) componentItem(slug, path.join(vueDir, slug))

/* ---- Keyframery 4.0: the Motion engine. motion-engine = the shared moves (core/motion-*-core.ts) and
   lib/keyframery-motion.ts (the v-move directive); <slug>-motion = the component on Motion. ---- */
const motionDir = path.join(root, "frameworks/vue-motion")
/* Every component has a Motion install: its vue-motion folder where the Motion engine changes it, else
   the CSS folder. Components it is built from arrive as their Motion installs too. */
const motionSlugs = fs.existsSync(motionDir) ? slugs : []
for (const slug of motionSlugs) componentItem(slug, fs.existsSync(path.join(motionDir, slug)) ? path.join(motionDir, slug) : path.join(vueDir, slug), true)
const motionEngine = {
  $schema: SCHEMA,
  name: "motion-engine",
  type: "registry:item",
  title: "Motion engine",
  description: "Keyframery 4.0's Motion engine for Vue: the shared moves run with Motion (motion.dev) on the same tokens and five motion styles, and the v-move directive. Every <component>-motion item depends on it.",
  dependencies: [`motion@${sharedDeps.motion.replace(/^[\^~]/, "")}`],
  registryDependencies: [`${BASE}/motion.json`],
  files: [
    ...(motionSlugs.length ? fs.readdirSync(path.join(motionDir, "core")).sort() : []).map((f) => ({ path: `registry/components/keyframery/core/${f}`, type: "registry:component", content: read(path.join(motionDir, "core", f)) })),
    ...(motionSlugs.length ? [{ path: "keyframery-motion.ts", type: "registry:lib", content: read(path.join(motionDir, "_lib/keyframery-motion.ts")) }] : []),
  ],
}
if (motionSlugs.length) fs.writeFileSync(path.join(outDir, "motion-engine.json"), JSON.stringify(motionEngine, null, 2) + "\n")

/* motion: lib/keyframery.ts plus the same CSS React's motion item adds (tokens, the five styles, ease utilities). */
const reactMotion = JSON.parse(read(path.join(root, "public/r/motion.json")))
const motion = {
  $schema: SCHEMA,
  name: "motion",
  type: "registry:lib",
  title: "Motion",
  description: "Keyframery's motion tokens and the five motion styles, plus speed for Vue (provide/inject) and KeyframeryProvider. Every Keyframery component depends on it.",
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["utils"],
  files: [{ path: "keyframery.ts", type: "registry:lib", content: read(path.join(vueDir, "_lib/keyframery.ts")) }],
  cssVars: reactMotion.cssVars,
  css: reactMotion.css,
}
fs.writeFileSync(path.join(outDir, "motion.json"), JSON.stringify(motion, null, 2) + "\n")

const all = {
  $schema: SCHEMA,
  name: "all",
  type: "registry:item",
  title: "All components",
  description: `Every Keyframery component for Vue (${slugs.length}) and the motion tokens.`,
  registryDependencies: [`${BASE}/motion.json`, ...slugs.map((s) => `${BASE}/${s}.json`)],
}
fs.writeFileSync(path.join(outDir, "all.json"), JSON.stringify(all, null, 2) + "\n")
const allMotion = {
  $schema: SCHEMA,
  name: "all-motion",
  type: "registry:item",
  title: "All components (Motion)",
  description: `Every Keyframery component for Vue (${slugs.length}), on Motion (motion.dev) where a Motion version exists, and the motion tokens.`,
  registryDependencies: [`${BASE}/motion.json`, `${BASE}/motion-engine.json`, ...slugs.map((s) => `${BASE}/${s}-motion.json`)],
}
if (motionSlugs.length) fs.writeFileSync(path.join(outDir, "all-motion.json"), JSON.stringify(allMotion, null, 2) + "\n")

/* The admins install alongside Keyframery components, at the project's components alias. */
function templateItem(slug, title, description) {
  const dir = path.join(root, `frameworks/templates/vue/${slug}`)
  const files = fs.readdirSync(dir, { recursive: true })
    .filter((file) => /\.(vue|ts|css)$/.test(file))
    .sort()
    .map((file) => ({
      path: `registry/components/${slug}/${file}`,
      type: "registry:component",
      content: read(path.join(dir, file)).replace(/(["'`])\/demo\//g, "$1https://keyframery.com/demo/"),
    }))
  const code = files.map(({ content }) => content).join("\n")
  const components = [...new Set([...code.matchAll(/["']@\/components\/keyframery\/([\w-]+)["']/g)].map((m) => m[1]))].sort()
  for (const component of components) {
    if (!slugs.includes(component)) problems.push(`${slug} imports missing component ${component}`)
  }
  const packages = new Set(["@ui-sdk/vue", "@ui-sdk/core"])
  for (const spec of importsOf(code)) {
    if (spec !== "vue" && !spec.startsWith("@/")) packages.add(pkgName(spec))
  }
  const item = {
    $schema: SCHEMA,
    name: slug,
    type: "registry:block",
    title,
    description,
    dependencies: [...packages].map(pin).sort(),
    registryDependencies: [`${BASE}/motion.json`, ...components.map((component) => `${BASE}/${component}.json`)],
    files,
  }
  fs.writeFileSync(path.join(outDir, `${slug}.json`), JSON.stringify(item, null, 2) + "\n")
  /* The same admin on Motion: the same files, with every component installed as its Motion version. */
  const motionItem = {
    ...item,
    name: `${slug}-motion`,
    title: `${title} (Motion)`,
    description: `${description} Includes Motion (motion.dev) for supported effects.`,
    registryDependencies: [`${BASE}/motion.json`, `${BASE}/motion-engine.json`, ...components.map((component) => `${BASE}/${component}-motion.json`)],
  }
  fs.writeFileSync(path.join(outDir, `${slug}-motion.json`), JSON.stringify(motionItem, null, 2) + "\n")
  return [item, motionItem]
}
const [backroom, backroomMotion] = templateItem("backroom", "Backroom store admin", "A complete store admin for Tideline Prints, built with Keyframery and UI SDK for Vue.")
const [frontdesk, frontdeskMotion] = templateItem("frontdesk", "Frontdesk SaaS and CRM admin", "A SaaS and CRM workspace for Larkspur, built with Keyframery and UI SDK for Vue.")

/* The index shadcn-vue's directory and `shadcn-vue search` read. */
fs.writeFileSync(
  path.join(outDir, "registry.json"),
  JSON.stringify(
    {
      $schema: "https://shadcn-vue.com/schema/registry.json",
      name: "keyframery",
      homepage: "https://keyframery.com/docs/installation/vue",
      items: [
        motion,
        ...(motionSlugs.length ? [motionEngine] : []),
        ...slugs.flatMap((s) => [s, ...(motionSlugs.includes(s) ? [`${s}-motion`] : [])]).map((s) => JSON.parse(read(path.join(outDir, `${s}.json`)))),
        backroom,
        backroomMotion,
        frontdesk,
        frontdeskMotion,
        all,
        ...(motionSlugs.length ? [allMotion] : []),
      ].map(({ $schema, content, files, css, ...rest }) => ({
        ...rest,
        ...(files ? { files: files.map(({ content, ...f }) => f) } : {}),
      })),
    },
    null,
    2,
  ) + "\n",
)

if (problems.length) {
  console.error(`registry (vue): ${problems.join("; ")}`)
  process.exit(1)
}
console.log(`registry (vue): ${slugs.length} components + Backroom + Frontdesk + motion + all -> ${path.relative(root, outDir)}`)
