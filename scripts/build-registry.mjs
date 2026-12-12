// Builds the shadcn registry for Keyframery UI.
//
//   node scripts/build-registry.mjs [outDir]      (default outDir: public/r)
//
// Source of truth: src/components/{core,primitives,ui}/<slug>, the motion tokens in src/index.css
// and content/components.json (descriptions). The script writes installable copies to
// registry/components/keyframery/..., a registry.json at the project root, then runs
// `shadcn build`, which serves each item at https://keyframery.com/r/<slug>.json.
//
// In a user's project every component lands in components/keyframery/, so nothing overwrites
// the components/ui/ files a shadcn project already has.
import { execFileSync } from "node:child_process"
import { integrateContent } from "./integrate-content.mjs"
import fs from "node:fs"
import path from "node:path"
import { template } from "../site/lib/templates.ts"

const root = path.resolve(import.meta.dirname, "..")
integrateContent(root)
const outDir = path.resolve(root, process.argv[2] ?? "public/r")
const src = (...p) => path.join(root, "src", ...p)
const descriptions = JSON.parse(fs.readFileSync(path.join(root, "content/components.json"), "utf8"))

/* Keep the SDKs and editor engine on their tested versions. */
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"))
const pin = (name) => `${name}@${pkg.dependencies[name]}`

const slugs = fs
  .readdirSync(src("components/ui"))
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => f.replace(/\.tsx$/, ""))
  .sort()

const title = (slug) =>
  slug
    .split("-")
    .map((w) => (w === "otp" ? "OTP" : w[0].toUpperCase() + w.slice(1)))
    .join(" ")

/* Rewrite the lab's imports to where the files land in a user's project. The shadcn CLI then
   maps "@/components" and "@/lib" onto the project's own aliases. */
function rewrite(code) {
  return code
    /* Keyframery 4.0's Motion engine: the shared moves and React's useMove. */
    .replace(/"@\/components\/core\/motion\/([a-z-]+)"/g, '"@/components/keyframery/core/motion-$1-core"')
    .replace(/(["'])\.\/(spring|tokens|moves)\1/g, '$1./motion-$2-core$1')
    .replaceAll('"@/components/motion/use-move"', '"@/components/keyframery/motion/use-move"')
    .replaceAll('"@/components/primitives/', '"@/components/keyframery/primitives/')
    .replace(/"@\/components\/core\/([a-z0-9-]+)"/g, '"@/components/keyframery/core/$1-core"')
    .replaceAll('"@/components/ui/', '"@/components/keyframery/')
}

function npmDeps(code) {
  const deps = new Set()
  /* Only real import/export statements: a comment or a string that says `from "…"` is not a package. */
  for (const [, spec] of code.matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+["']([^"']+)["']/gm)) {
    if (spec.startsWith("@ui-sdk/")) {
      deps.add(pin("@ui-sdk/react"))
      deps.add(pin("@ui-sdk/core"))
    }
    else if (spec === "ai" || spec === "@ai-sdk/react") deps.add(pin(spec))
    else if (!spec.startsWith("@/") && !spec.startsWith(".") && !spec.startsWith("node:") &&
        spec !== "react" && spec !== "react-dom") {
      const name = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]
      deps.add(name.startsWith("@tiptap/") || name === "shiki" ? pin(name) : name)
    }
  }
  return deps
}

/* A core file named `<component>-<something>.ts` that isn't a component itself is that component's own
   helper (diff-viewer-diff.ts holds Diff Viewer's algorithm): it ships inside the component's item. */
const helpersOf = (slug, all) =>
  fs.readdirSync(src("components/core")).map((f) => f.replace(/\.ts$/, "")).filter((name) => name.startsWith(`${slug}-`) && !all.includes(name))

function localDeps(code, self, helpers = []) {
  const deps = new Set()
  for (const [, slug] of code.matchAll(/"@\/components\/(?:ui|primitives|core)\/([a-z0-9-]+)"/g)) if (slug !== self && !helpers.includes(slug)) deps.add(slug)
  return deps
}

/* ---- the shared motion item: tokens, the five styles and the three easing utilities ---- */
const css = fs.readFileSync(src("index.css"), "utf8")
const ease = Object.fromEntries([...css.matchAll(/--ease-(house|spring|pop):\s*([^;]+);/g)].slice(0, 3).map((m) => [m[1], m[2].trim()]))
/* The defaults on :root (Subtle: --kf-speed and --kf-flourish), read from the :root block in index.css that
   sets them, so the registry and the site can't drift. */
const rootBody = [...css.matchAll(/\n:root\s*\{([^}]+)\}/g)].map((m) => m[1]).find((body) => body.includes("--kf-speed")) ?? ""
const rootVars = Object.fromEntries([...rootBody.matchAll(/(--kf-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
if (rootVars["--kf-speed"] === undefined || rootVars["--kf-flourish"] === undefined) throw new Error("index.css: :root must set --kf-speed and --kf-flourish")
const styles = {}
for (const [, name, body] of css.matchAll(/\[data-motion="(\w+)"\]\s*\{([^}]+)\}/g)) {
  styles[`[data-motion="${name}"]`] = Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  )
}
/* Components have no `target`. Without one, the CLI places each
   file under the project's own components or lib alias, keeping the path after "components/" or "lib/":
   registry/components/keyframery/tabs.tsx installs as <components>/keyframery/tabs.tsx everywhere. */
const motionItem = {
  name: "motion",
  type: "registry:item",
  title: "Motion",
  description:
    "Keyframery's motion tokens: the house easing, two springs written as CSS, a speed setting, the five motion styles (Subtle, the default, plus Calm, Springy, Snappy and Playful), the flourish setting and the speed prop helpers with KeyframeryProvider. Every Keyframery component depends on it.",
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["utils"],
  files: [{ path: "registry/lib/keyframery.tsx", type: "registry:lib" }],
  /* Tailwind's bare `transition` follows the motion style too (shadcn writes these to @theme inline). */
  cssVars: {
    theme: {
      "--default-transition-duration": "calc(150ms * var(--kf-speed, 1))",
      "--default-transition-timing-function": "var(--ease-house)",
    },
  },
  css: {
    "@layer base": {
      ":root": {
        ...rootVars,
        "--ease-house": ease.house,
        "--ease-spring": ease.spring,
        "--ease-pop": ease.pop,
      },
      ...styles,
    },
    "@utility ease-house": { "transition-timing-function": "var(--ease-house)" },
    "@utility ease-spring": { "transition-timing-function": "var(--ease-spring)" },
    "@utility ease-pop": { "transition-timing-function": "var(--ease-pop)" },
  },
}

/* ---- one item per component ---- */
const genDir = path.join(root, "registry")
fs.rmSync(genDir, { recursive: true, force: true })
fs.mkdirSync(path.join(genDir, "components/keyframery/primitives"), { recursive: true })
fs.mkdirSync(path.join(genDir, "components/keyframery/core"), { recursive: true })
fs.mkdirSync(path.join(genDir, "lib"), { recursive: true })
fs.copyFileSync(src("lib/keyframery.tsx"), path.join(genDir, "lib/keyframery.tsx"))

const items = [motionItem]

/* ---- Keyframery 4.0: the Motion engine (motion.dev). `motion-engine` ships the shared moves; each
   `<slug>-motion` item is the component with its primitive swapped for the Motion one, installed at
   the very same path, so the styled file, templates and imports don't change. ---- */
const motionPrimitive = (slug) => src("components/motion/primitives", `${slug}.tsx`)
const motionSlugs = slugs.filter((slug) => fs.existsSync(motionPrimitive(slug)))
/* Where a Motion file is written for the build, and where it installs (patched in after shadcn build). */
const motionSourcePrefix = (slug) => `registry/motion/${slug}/`
{
  const files = []
  for (const [from, rel] of [
    ...["spring", "tokens", "moves"].map((n) => [src("components/core/motion", `${n}.ts`), `components/keyframery/core/motion-${n}-core.ts`]),
    [src("components/motion/use-move.ts"), "components/keyframery/motion/use-move.ts"],
  ]) {
    fs.mkdirSync(path.dirname(path.join(genDir, rel)), { recursive: true })
    fs.writeFileSync(path.join(genDir, rel), rewrite(fs.readFileSync(from, "utf8")))
    files.push({ path: `registry/${rel}`, type: "registry:component" })
  }
  items.push({
    name: "motion-engine",
    type: "registry:item",
    title: "Motion engine",
    description:
      "Keyframery 4.0's Motion engine: the shared moves (Stretch, Press, Direction and the rest) run with Motion (motion.dev), reading the same tokens and five motion styles as the CSS engine. Every <component>-motion item depends on it.",
    dependencies: [pin("motion")],
    registryDependencies: ["@keyframery/motion"],
    files,
  })
}
/* Shared core helpers travel with the components that use them, without installing unrelated UI. */
for (const name of ["agent-content"]) {
  const rel = `components/keyframery/core/${name}-core.ts`
  const code = fs.readFileSync(src("components/core", `${name}.ts`), "utf8")
  fs.writeFileSync(path.join(genDir, rel), rewrite(code))
  items.push({
    name,
    type: "registry:item",
    title: "Agent content",
    description: "Read-only content exposure for Keyframery's UI SDK primitives.",
    files: [{ path: `registry/${rel}`, type: "registry:component" }],
  })
}
for (const slug of slugs) {
  const files = []
  const deps = new Set()
  const reg = new Set(["@keyframery/motion"])
  const helpers = helpersOf(slug, slugs)
  /* A component UI SDK doesn't ship has a third file: its behaviour, defined on UI SDK's core, plus any
     helpers of its own. */
  for (const [kind, rel, ext, name] of [
    ...helpers.map((h) => ["core", `components/keyframery/core/${h}-core.ts`, "ts", h]),
    ["core", `components/keyframery/core/${slug}-core.ts`, "ts", slug],
    ["primitives", `components/keyframery/primitives/${slug}.tsx`, "tsx", slug],
    ["ui", `components/keyframery/${slug}.tsx`, "tsx", slug],
  ]) {
    const file = src("components", kind, `${name}.${ext}`)
    if (!fs.existsSync(file)) continue
    const code = fs.readFileSync(file, "utf8")
    npmDeps(code).forEach((d) => deps.add(d))
    localDeps(code, slug, helpers).forEach((d) => reg.add(`@keyframery/${d}`))
    fs.writeFileSync(path.join(genDir, rel), rewrite(code))
    files.push({ path: `registry/${rel}`, type: "registry:component" })
  }
  if (!descriptions[slug]) console.warn(`! no description for ${slug} in content/components.json`)
  /* Every component has a Motion install. Where it has a Motion primitive, that primitive replaces the
     CSS one at the same path; where it has none (nothing Motion can add), the files are the CSS ones.
     Either way the components it is built from arrive as their Motion installs too, so installing one
     Motion item never brings back a CSS primitive over a Motion one. */
  {
    const primRel = `components/keyframery/primitives/${slug}.tsx`
    const mdeps = new Set(deps)
    const mreg = new Set([...reg, "@keyframery/motion-engine"])
    let mfiles = files
    if (motionSlugs.includes(slug)) {
      const code = fs.readFileSync(motionPrimitive(slug), "utf8")
      const out = path.join(root, motionSourcePrefix(slug), primRel)
      fs.mkdirSync(path.dirname(out), { recursive: true })
      fs.writeFileSync(out, rewrite(code))
      npmDeps(code).forEach((d) => (d === "motion" ? mdeps.add(pin("motion")) : mdeps.add(d)))
      localDeps(code, slug).forEach((d) => mreg.add(`@keyframery/${d}`))
      mfiles = files.map((f) => (f.path === `registry/${primRel}` ? { ...f, path: `${motionSourcePrefix(slug)}${primRel}` } : f))
    }
    items.push({
      name: `${slug}-motion`,
      type: "registry:component",
      title: `${title(slug)} (Motion)`,
      description: `${descriptions[slug] ?? `${title(slug)} for UI SDK, animated.`} Includes Motion (motion.dev) for supported effects.`,
      dependencies: [...mdeps].sort(),
      registryDependencies: [...mreg].map((d) => (slugs.includes(d.replace("@keyframery/", "")) ? `${d}-motion` : d)),
      files: mfiles,
    })
  }
  items.push({
    name: slug,
    type: "registry:component",
    title: title(slug),
    description: descriptions[slug] ?? `${title(slug)} for UI SDK, animated.`,
    dependencies: [...deps].sort(),
    registryDependencies: [...reg],
    files,
  })
}

/* A template may import a component's core helper directly (core/event-calendar-date). Such a file has no
   item of its own: it ships with the component whose name it extends, so depend on that component. */
function owningItem(dep) {
  if (slugs.includes(dep)) return dep
  const owner = slugs.filter((slug) => dep.startsWith(`${slug}-`)).sort((a, b) => b.length - a.length)[0]
  if (!owner) throw new Error(`template imports ${dep}, which no component ships`)
  return owner
}

/* ---- templates: whole pages and apps (src/templates/<slug>), installed into components/<slug>/ ---- */
const templatesDir = src("templates")
const templateSlugs = fs.existsSync(templatesDir)
  ? fs.readdirSync(templatesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !template(entry.name)?.draft)
      .map((entry) => entry.name)
      .sort()
  : []
for (const slug of templateSlugs) {
  const files = []
  const deps = new Set()
  const reg = new Set(["@keyframery/motion"])
  function addFile(relative, code, target) {
    const filename = path.join(genDir, relative)
    fs.mkdirSync(path.dirname(filename), { recursive: true })
    fs.writeFileSync(filename, code)
    files.push(target
      ? { path: `registry/${relative}`, type: "registry:page", target }
      : { path: `registry/${relative}`, type: "registry:component" })
  }
  const templateDir = path.join(templatesDir, slug)
  const sources = fs.readdirSync(templateDir)
  const serverDir = path.join(root, "app/api/ask/server")
  if (fs.existsSync(path.join(serverDir, "templates", `${slug}.ts`))) {
    const shared = fs.readdirSync(serverDir, { withFileTypes: true }).filter((entry) => entry.isFile())
    sources.push(...shared.map(({ name }) => `server/${name}`), `server/templates/${slug}.ts`)
  }
  for (const file of sources.sort()) {
    if (!/\.(tsx|ts|css)$/.test(file)) continue
    const server = file.startsWith("server/")
    const name = server ? file.slice("server/".length) : file
    const code = fs.readFileSync(path.join(server ? serverDir : templateDir, name), "utf8")
    if (!file.endsWith(".css")) {
      npmDeps(code).forEach((d) => deps.add(d))
      localDeps(code, slug).forEach((d) => reg.add(`@keyframery/${owningItem(d)}`))
    }
    const rewritten = rewrite(code)
    if (server) {
      // Keep the Node modules with the route so client-only Vite projects skip them together.
      const target = `app/api/ask/${name === "install-route.ts" ? "route.ts" : name}`
      const installed = name === "default-template.ts"
        ? rewritten.replace('"./templates/backroom"', `"./templates/${slug}"`)
        : rewritten
      addFile(`templates/${slug}/${target}`, installed.replaceAll(`from "@/templates/${slug}/`, `from "@/components/${slug}/`), target)
    } else {
      // The photos stay on keyframery.com until a project swaps in its own. A path can open with any
      // quote: data.ts builds each print's photo in a template string.
      addFile(`components/${slug}/${file}`, rewritten.replace(/(["'`])\/demo\//g, "$1https://keyframery.com/demo/"))
    }
  }
  const entry = template(slug)
  if (!entry?.description) console.warn(`! no description for the ${slug} template in site/lib/templates.ts`)
  items.push({
    name: slug,
    type: "registry:block",
    title: entry?.registryTitle ?? `${title(slug)} landing page`,
    description: entry?.description ?? `${title(slug)}: a landing page template.`,
    dependencies: [...deps].sort(),
    registryDependencies: [...reg],
    files,
  })
  /* The same template on Motion: the same files, with every component it uses installed as its Motion
     version (they share paths, so the template's imports don't change). */
  items.push({
    name: `${slug}-motion`,
    type: "registry:block",
    title: `${entry?.registryTitle ?? `${title(slug)} landing page`} (Motion)`,
    description: `${entry?.description ?? `${title(slug)}: a landing page template.`} Includes Motion (motion.dev) for supported effects.`,
    dependencies: [...deps].sort(),
    registryDependencies: ["@keyframery/motion-engine", ...[...reg].map((d) => (slugs.includes(d.replace("@keyframery/", "")) ? `${d}-motion` : d))],
    files,
  })
}

/* "all" installs every component in one go. */
items.push({
  name: "all",
  type: "registry:item",
  title: "All components",
  description: `Every Keyframery UI component (${slugs.length}) and the motion tokens.`,
  registryDependencies: ["@keyframery/motion", ...slugs.map((s) => `@keyframery/${s}`)],
})

/* "all-motion": every component, on Motion where it has a Motion version. */
items.push({
  name: "all-motion",
  type: "registry:item",
  title: "All components (Motion)",
  description: `Every Keyframery UI component (${slugs.length}), with Motion helpers for supported effects and shared style tokens.`,
  registryDependencies: ["@keyframery/motion", "@keyframery/motion-engine", ...slugs.map((s) => `@keyframery/${s}-motion`)],
})

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "keyframery",
  homepage: "https://keyframery.com",
  items,
}
fs.writeFileSync(path.join(root, "registry.json"), JSON.stringify(registry, null, 2) + "\n")

fs.mkdirSync(outDir, { recursive: true })
execFileSync(path.join(root, "node_modules/.bin/shadcn"), ["build", "registry.json", "-o", outDir], {
  cwd: root,
  stdio: "inherit",
})
/* Each Motion primitive was built from its own folder; it installs at the CSS primitive's path. */
for (const slug of motionSlugs) {
  const file = path.join(outDir, `${slug}-motion.json`)
  const item = JSON.parse(fs.readFileSync(file, "utf8"))
  for (const f of item.files) f.path = f.path.replace(motionSourcePrefix(slug), "registry/")
  fs.writeFileSync(file, JSON.stringify(item, null, 2) + "\n")
}
console.log(`registry: ${slugs.length} components + ${templateSlugs.length} templates + motion + all -> ${path.relative(root, outDir)}`)

/* The website loads each demo on demand. List them for it (the lab finds them with a glob). */
const demoSlugs = fs
  .readdirSync(src("demos"))
  .map((f) => f.replace(/\.tsx$/, ""))
  .filter((s) => slugs.includes(s))
  .sort()
fs.writeFileSync(
  path.join(root, "site/lib/demo-loaders.ts"),
  `// Generated by scripts/build-registry.mjs. Do not edit.\n` +
    `import type { DemoModule } from "./demo-types"\n\n` +
    `export const demoLoaders: Record<string, () => Promise<DemoModule>> = {\n` +
    demoSlugs.map((s) => `  "${s}": () => import("@/demos/${s}"),`).join("\n") +
    `\n}\n`,
)
console.log(`site: ${demoSlugs.length} demo loaders -> site/lib/demo-loaders.ts`)

/* The small examples on each docs page: src/examples/<slug>/<nn>-<name>.tsx, loaded on demand as
   "<slug>/<name>". usage.tsx is shown as code only, so it isn't listed. */
const examples = []
for (const slug of fs.existsSync(src("examples")) ? fs.readdirSync(src("examples")).sort() : [])
  for (const f of fs.readdirSync(src("examples", slug)).sort())
    if (/^\d+-[\w-]+\.tsx$/.test(f)) examples.push([`${slug}/${f.replace(/^\d+-|\.tsx$/g, "")}`, `${slug}/${f.replace(/\.tsx$/, "")}`])
fs.writeFileSync(
  path.join(root, "site/lib/example-loaders.ts"),
  `// Generated by scripts/build-registry.mjs. Do not edit.\n` +
    `import type * as React from "react"\n\n` +
    `export const exampleLoaders: Record<string, () => Promise<{ default: React.ComponentType }>> = {\n` +
    examples.map(([key, file]) => `  "${key}": () => import("@/examples/${file}"),`).join("\n") +
    `\n}\n`,
)
console.log(`site: ${examples.length} example loaders -> site/lib/example-loaders.ts`)
