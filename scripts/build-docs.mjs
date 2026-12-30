// Writes one docs page per component to content/docs/components/<slug>.mdx.
//
//   node scripts/build-docs.mjs
//
// Each page is built from the component's own source: its demo (the live preview and the example),
// its exports (the parts table), content/components.json (the description) and content/moves.json
// (what moves). Hand-written pages live next to them in content/docs and are never touched, except the
// marked blocks on the manual installation page, written from the registry and the source.
import { integrateContent } from "./integrate-content.mjs"
import fs from "node:fs"
import path from "node:path"
import ts from "typescript"

import { convertSolid } from "./frameworks/solid-parity-examples.mjs"
import { webExample } from "./frameworks/web-examples.mjs"
import { motionCss } from "./lib/motion-css.mjs"
import { readProps } from "./lib/props.mjs"
import { createPreviewSource } from "./lib/preview-source.mjs"

const root = path.resolve(import.meta.dirname, "..")
integrateContent(root)
const read = (f) => fs.readFileSync(path.join(root, f), "utf8")
/* A component name inside a sentence: "OTP Input" becomes "OTP input", "Accordion" becomes "accordion". */
const inSentence = (name) => name.split(" ").map((w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase())).join(" ")

/* Supported adapters use the bench's ports of the React examples. The tabs share one framework
   choice across the page (Fumadocs groupId + persist), and the previews stay the React render. */
const productCopy = JSON.parse(read("content/product.json"))
const vueOn = productCopy.frameworks.some((f) => f.name === "Vue" && f.status === "supported") || process.env.KF_DOCS_VUE === "1" // local preview before release
const svelteOn = productCopy.frameworks.some((f) => f.name === "Svelte" && f.status === "supported") || process.env.KF_DOCS_SVELTE === "1"
const solidOn = productCopy.frameworks.some((f) => f.name === "Solid" && f.status === "supported")
const webOn = productCopy.frameworks.some((f) => f.name === "Web Components" && f.status === "supported")
const hasVue = (slug) => vueOn && fs.existsSync(path.join(root, "frameworks/vue", slug))
const hasSvelte = (slug) => svelteOn && fs.existsSync(path.join(root, "frameworks/svelte", slug))

/* The `// Title` and `// description` lines at the top of the script belong to the example's heading. */
function benchExample(framework, slug, file) {
  const f = `frameworks/bench/examples/${framework}/${slug}/${file.replace(/\.tsx$/, `.${framework}`)}`
  if (!fs.existsSync(path.join(root, f))) return null
  const scriptHeader = framework === "vue" ? /(<script setup[^>]*>\n)(?:\/\/.*\n)+\n*/ : /(<script[^>]*>\n)(?:\/\/.*\n)+\n*/
  const code = read(f).replace(scriptHeader, "$1").trim()
  // The installed component barrel resolves as an explicit .js entry under the current SvelteKit #lib alias.
  return framework === "svelte"
    ? code.replace(/(from ["'])\$lib\/components\/keyframery\/([\w-]+)(["'])/g, "$1#lib/components/keyframery/$2/index.js$3")
    : code
}

function frameworkTabs(react, vue, svelte, solid, web) {
  const tabs = [["React", react], ["Vue", vue], ["Svelte", svelte], ["Solid", solid], ["Web Components", webOn && web]].filter(([, code]) => code)
  if (tabs.length === 1) return react
  const items = tabs.map(([name]) => JSON.stringify(name)).join(", ")
  return [
    `<Tabs groupId="framework" persist items={[${items}]}>`,
    ...tabs.flatMap(([name, code]) => [
      name === "Svelte" ? '<Tab value="Svelte" className="p-0 [&_figure]:border-none">' : `<Tab value="${name}">`,
      "", code, "", "</Tab>",
    ]),
    "</Tabs>",
  ].join("\n")
}
const descriptions = JSON.parse(read("content/components.json"))
const motion = JSON.parse(read("content/moves.json"))
/* Optional shorter motion lines for search snippets, when a description is too long to fit after the lead. */
const seoDescriptions = fs.existsSync(path.join(root, "content/seo-descriptions.json")) ? JSON.parse(read("content/seo-descriptions.json")) : {}
/* The search keyword per component page (content/seo-keywords.json, Ubersuggest 9 Dec 2026): title, H1, snippet lead, intro, FAQ. */
const seoKeywords = JSON.parse(read("content/seo-keywords.json"))
const shadcnLacks = new Set(seoKeywords.shadcnLacks)
const SUFFIX = " | Keyframery".length
const fits = (t) => t.length + SUFFIX <= 60
function seoFor(slug, rawName, group, onSdk) {
  const o = seoKeywords.pages[slug] ?? {}
  if (o.skip) return null
  const N = o.name ?? rawName.replace(/\b[a-z]/g, (c) => c.toUpperCase())
  const lower = inSentence(N)
  const ai = o.ai ?? group === "AI"
  const options = ai
    ? [`AI ${N} Component for React and shadcn`, `AI ${N} for React and shadcn`, `AI ${N} Component`]
    : [`Shadcn ${N}: Animated React ${N} Component`, `Shadcn ${N}: Animated React ${N}`, `Shadcn ${N}: React ${N} Component`, `Shadcn ${N}: React ${N}`, `Shadcn ${N} for React`, `Shadcn ${N}`]
  const title = o.title ?? options.find(fits)
  if (!fits(title)) throw new Error(`${slug}: seo title over 60 characters with the suffix: ${title}`)
  const keyword = o.keyword ?? (ai ? `AI ${lower} component` : `shadcn ${lower}`)
  const h1 = o.h1 ?? (ai ? `AI ${N}` : `Shadcn ${N}`)
  // UI SDK in every snippet: it's what the library is, and "ui sdk <component>" searches exist (GSC, Dec 2026).
  const how = onSdk ? "built on Vercel's UI SDK and animated in plain CSS" : "animated in plain CSS"
  const lead = ai
    ? `Free AI ${lower} component for React, Vue, Svelte, Solid and Web Components chat UIs, ${how}.`
    : `Free shadcn ${lower} for React, Vue, Svelte, Solid and Web Components, ${how}.`
  return { title, keyword, h1, lead, lower, ai }
}
const theming = fs.existsSync(path.join(root, "content/theming.json")) ? JSON.parse(read("content/theming.json")) : {}
const out = path.join(root, "content/docs/components")
fs.mkdirSync(out, { recursive: true })

const sdkPart = { "context-menu": "menu", "motion-style": "preferences" }
const dateSlugs = ["calendar", "date-picker", "date-input"]

/* Paths as they land in a user's project after `npx shadcn add`. */
const installed = (code) =>
  code
    .replaceAll('"@/components/primitives/', '"@/components/keyframery/primitives/')
    .replace(/"@\/components\/core\/([a-z0-9-]+)"/g, '"@/components/keyframery/core/$1-core"')
    .replaceAll('"@/components/ui/', '"@/components/keyframery/')

/* Code and edit positions come from the demo itself, never a separate hand-written snippet. */
const example = (slug) => createPreviewSource(read(`src/demos/${slug}.tsx`), `${slug}.tsx`)

/* ---- examples, props and keyboard for the new page sections ---- */

/* An example file starts with `// Title` and optional `// description` lines. */
function exampleHeader(code) {
  const lines = code.match(/^(?:\/\/.*\n)+/)?.[0].split("\n").filter(Boolean).map((l) => l.replace(/^\/\/\s?/, "")) ?? []
  return { title: lines[0] ?? "Example", about: lines.slice(1).join(" ").trim() }
}
const exampleCode = (code) => installed(code.replace(/^(?:\/\/.*\n)+\n*/, "")).trim()

/* The usage example's JSX, cut down to the component's own parts, as a tree. Repeated siblings
   (three items in a row) show once. */
function anatomy(code, parts) {
  const sf = ts.createSourceFile("usage.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const build = (node) => {
    const out = []
    const visit = (n) => {
      if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) {
        const tag = (ts.isJsxElement(n) ? n.openingElement : n).tagName.getText(sf)
        const kids = ts.isJsxElement(n) ? n.children.flatMap((c) => build(c)) : []
        if (parts.has(tag)) {
          out.push({ tag, kids })
          return
        }
        out.push(...kids)
        return
      }
      ts.forEachChild(n, visit)
    }
    visit(node)
    return out
  }
  const fn = sf.statements.find((s) => ts.isFunctionDeclaration(s) && s.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) ?? sf
  const key = (n) => n.tag + "(" + n.kids.map(key).join(",") + ")"
  const dedupe = (nodes) => nodes.filter((n, i) => i === 0 || key(n) !== key(nodes[i - 1])).map((n) => ({ ...n, kids: dedupe(n.kids) }))
  const roots = dedupe(build(fn))
  if (!roots.length) return null
  const lines = []
  const draw = (n, prefix, last, top) => {
    lines.push(top ? n.tag : `${prefix}${last ? "└── " : "├── "}${n.tag}`)
    const next = top ? "" : prefix + (last ? "    " : "│   ")
    n.kids.forEach((k, i) => draw(k, next, i === n.kids.length - 1, false))
  }
  roots.forEach((r) => draw(r, "", true, true))
  return lines.join("\n")
}
const usageOrder = (tree) => (tree ? [...new Set(tree.split("\n").map((l) => l.replace(/^[\s│├└─]+/, "")))] : [])

const SPEED_TYPE = '"fast" | "normal" | "slow" | number'

function rootPart(slug, api) {
  return api.parts.find((p) => p.props.some((x) => x.name === "speed"))?.name ?? null
}

function speedSnippet(slug, root) {
  if (slug === "toast") return `<ToastRegion speed="fast" />`
  if (slug === "preferences") return `<PreferenceSwitcher preference={view} speed="fast" />`
  if (slug === "motion-style") return `<MotionStyleSwitcher speed="fast" />`
  if (slug === "agent-pointer") return `<AgentPointer controller={pointer} speed="fast" />`
  return `<${root} speed="fast">\n  …\n</${root}>`
}

/* One table per part that has props of its own, the root first; the rest in one line. */
function apiSections(api, order) {
  const rank = (name) => {
    const i = order.indexOf(name)
    return i === -1 ? 999 : i
  }
  const withProps = api.parts.filter((p) => p.props.length).sort((a, b) => rank(a.name) - rank(b.name))
  const plain = api.parts.filter((p) => !p.props.length).sort((a, b) => rank(a.name) - rank(b.name))
  const out = []
  for (const part of withProps) {
    const rows = part.props.map((p) => ({ ...p, type: p.name === "speed" ? SPEED_TYPE : p.type, full: p.name === "speed" ? undefined : p.full }))
    out.push(`### ${part.name}`, "")
    if (part.element) out.push(`Renders a \`<${part.element}>\`, and takes its props too.`, "")
    out.push(`<PropsTable rows={${JSON.stringify(rows.map(({ name, type, full, default: d, description, required }) => ({ name, type, full, default: d, description, required })))}} />`, "")
  }
  if (plain.length)
    out.push(
      withProps.length ? "### Other parts" : "### Parts",
      "",
      "These take the props of the element they render, and nothing else:",
      "",
      ...plain.map((p) => `- \`${p.name}\`${p.element && p.element !== "element" ? `: a \`<${p.element}>\`` : ""}`),
      "",
    )
  return out
}

/* What the registry says this component needs, so the Manual tab can list it. */
const registry = fs.existsSync(path.join(root, "registry.json")) ? JSON.parse(read("registry.json")) : { items: [] }
function registryItem(slug) {
  const item = registry.items.find((i) => i.name === slug) ?? {}
  const npm = [...new Set([...(item.dependencies ?? []), "clsx", "tailwind-merge"])]
  const local = (item.registryDependencies ?? []).map((d) => d.replace("@keyframery/", "")).filter((d) => d !== "motion")
  const coreHelpers = (item.files ?? []).flatMap(({ path }) => {
    const name = /^registry\/components\/keyframery\/core\/([a-z-]+)-core\.ts$/.exec(path)?.[1]
    return name && name !== slug ? [name] : []
  })
  return { npm, local, coreHelpers }
}

/* A dependency links to its docs page when it has one. A helper without a page (agent-content) is named in code:
   a link to /docs/components/<helper> would be a 404. */
const depLink = (d) => (slugs.includes(d) ? `[${d}](/docs/components/${d})` : `\`${d}\``)

/* The install card's data (site/components/docs/install-block.tsx): per framework, the command and what it adds.
   The React manual steps follow as the card's children; Vue points at its registry item instead. */
const dep = (d) => (slugs.includes(d) ? { name: d, href: `/docs/components/${d}` } : { name: d })
function installData(slug, { onSdk, core, deps, installSlugs, examplesUse }) {
  const react = {
    name: "React",
    command: `npx shadcn@latest add ${installSlugs.map((name) => `@keyframery/${name}`).join(" ")}`,
    root: "components/keyframery/",
    files: [`${slug}.tsx`, `primitives/${slug}.tsx`, ...(core ? [`core/${slug}-core.ts`] : []), ...deps.coreHelpers.map((name) => `core/${name}-core.ts`)],
    installs: [...(onSdk ? ["UI SDK"] : []), "Motion tokens"],
    buildsOn: deps.local.map(dep),
    forExamples: examplesUse.map(dep),
    // Keyframery 4.0: the same component on Motion (motion.dev). Same files at the same paths, plus the engine.
    motion: {
      command: `npx shadcn@latest add ${installSlugs.map((name) => `@keyframery/${name}-motion`).join(" ")}`,
      installs: [...(onSdk ? ["UI SDK"] : []), "Motion tokens", "Motion engine"],
      registry: `https://keyframery.com/r/${slug}-motion.json`,
    },
  }
  const frameworks = [react]
  if (hasVue(slug)) {
    const vueFiles = fs.readdirSync(path.join(root, "frameworks/vue", slug)).length
    frameworks.push({
      name: "Vue",
      command: `npx shadcn-vue@latest add ${installSlugs.map((name) => `https://keyframery.com/r/vue/${name}.json`).join(" ")}`,
      root: "components/keyframery/",
      files: [`${slug}/`],
      fileCount: vueFiles,
      installs: [...(onSdk ? ["UI SDK for Vue"] : []), "Motion tokens"],
      buildsOn: deps.local.map(dep),
      forExamples: examplesUse.map(dep),
      registry: `https://keyframery.com/r/vue/${slug}.json`,
      guide: { label: "Install for Vue", href: "/docs/installation/vue" },
      motion: {
        command: `npx shadcn-vue@latest add ${installSlugs.map((name) => `https://keyframery.com/r/vue/${name}-motion.json`).join(" ")}`,
        installs: [...(onSdk ? ["UI SDK for Vue"] : []), "Motion tokens", "Motion engine"],
        registry: `https://keyframery.com/r/vue/${slug}-motion.json`,
      },
    })
  }
  if (hasSvelte(slug)) {
    const registryRoot = "https://keyframery.com/r/svelte/"
    const url = (name) => `${registryRoot}${name}.json`
    const registryFile = `public/r/svelte/${slug}.json`
    const local = fs.existsSync(path.join(root, registryFile))
      ? (JSON.parse(read(registryFile)).registryDependencies ?? [])
        .filter((d) => d.startsWith(registryRoot) && d !== url("motion"))
        .map((d) => path.basename(d, ".json"))
      : deps.local
    frameworks.push({
      name: "Svelte",
      command: `npx shadcn-svelte@latest add ${installSlugs.map(url).join(" ")}`,
      root: "src/lib/components/keyframery/",
      files: [`${slug}/`],
      fileCount: fs.readdirSync(path.join(root, "frameworks/svelte", slug)).length,
      installs: ["UI SDK for Svelte", "Motion tokens"],
      buildsOn: local.map(dep),
      forExamples: examplesUse.map(dep),
      registry: url(slug),
      guide: { label: "Install for Svelte", href: "/docs/installation/svelte" },
      motion: {
        command: `npx shadcn-svelte@latest add ${installSlugs.map((name) => url(`${name}-motion`)).join(" ")}`,
        installs: ["UI SDK for Svelte", "Motion tokens", "Motion engine"],
        registry: url(`${slug}-motion`),
      },
    })
  }
  if (solidOn) {
    const base = "https://keyframery.com/r/solid/"
    const item = `public/r/solid/${slug}.json`
    const dependencies = fs.existsSync(path.join(root, item)) ? JSON.parse(read(item)).registryDependencies ?? [] : []
    const local = dependencies.map((url) => path.basename(url, ".json")).filter((d) => slugs.includes(d))
    const usage = read(`frameworks/bench/examples/solid/${slug}/usage.tsx`)
    const imports = [...usage.matchAll(/from "@\/components\/keyframery\/([\w-]+)"/g)].map((match) => match[1])
    const targets = [...new Set([...installSlugs, ...imports.filter((name) => !local.includes(name))])]
    const command = (suffix = "") => `npx shadcn@latest add ${targets.map((name) => `${base}${name}${suffix}.json`).join(" ")}`
    frameworks.push({
      name: "Solid",
      command: command(),
      root: "src/components/keyframery/",
      files: [`${slug}.tsx`],
      installs: ["UI SDK for Solid", "Motion tokens"],
      buildsOn: local.map(dep),
      forExamples: targets.slice(1).map(dep),
      registry: `${base}${slug}.json`,
      guide: { label: "Install for Solid", href: "/docs/installation/solid" },
      motion: {
        command: command("-motion"),
        installs: ["UI SDK for Solid", "Motion tokens", "Motion engine"],
        registry: `${base}${slug}-motion.json`,
      },
    })
  }
  if (webOn) {
    const command = `npx keyframery add ${slug} --web`
    const registry = `https://keyframery.com/r/web/${slug}`
    frameworks.push({
      name: "Web Components", command,
      root: "src/components/keyframery/",
      files: [slug + ".js", "chunks/", "keyframery.css"],
      installs: ["UI SDK", "Custom elements"], buildsOn: [], forExamples: [],
      registry: registry + ".json",
      guide: { label: "Install for Web Components", href: "/docs/installation/web" },
      motion: {
        command: command + " --motion", registry: registry + "-motion.json",
        installs: ["UI SDK", "Custom elements", "Motion engine"],
      },
    })
  }
  return { frameworks }
}

/* The manual step for what a component builds on: copy the ones with a page from their page, add helpers with the CLI. */
function manualDeps(local) {
  const pages = local.filter((d) => slugs.includes(d))
  const helpers = local.filter((d) => !slugs.includes(d))
  return [
    pages.length ? `Install ${pages.map(depLink).join(", ")} the same way first.` : "",
    helpers.length ? `Add ${helpers.map(depLink).join(", ")} with the CLI: \`npx shadcn@latest add ${helpers.map((d) => `@keyframery/${d}`).join(" ")}\`.` : "",
  ]
    .filter(Boolean)
    .join(" ")
}

/* The names a file exports with `export { A, B }` (types left out). */
function exportsOf(code) {
  const names = []
  for (const [, body] of code.matchAll(/export \{([^}]+)\}(?! from)/g))
    for (const part of body.split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop()
      if (name && !/^type\s/.test(part.trim()) && /^[A-Z]/.test(name)) names.push(name)
    }
  return [...new Set(names)]
}

const fence = (lang, code, title) => "```" + lang + (title ? ` title="${title}"` : "") + "\n" + code.trimEnd() + "\n```"
const yaml = (s) => JSON.stringify(s)

/* Reuse the exact Solid fixtures exercised by the parity bench. Stateful demos
   with different framework APIs have their own Solid source as well. */
function solidExample(slug, file, react) {
  const fixture = `frameworks/bench/examples/solid/${slug}/${file}`
  if (fs.existsSync(path.join(root, fixture))) return exampleCode(read(fixture))
  if (file === "usage.tsx") throw new Error(`Missing Solid usage example: ${slug}`)
  const code = convertSolid(react, slug)
    .replace(/render=\{<(\w+)([^>]*?)\/>\}/g, "render={(props) => <$1 {...props}$2/>}")
    .replaceAll("React.Fragment", "")
    .replaceAll('import type * as React from "react"', "")
    .replaceAll("React.ComponentProps", "ComponentProps")
    .replace(/<(Select|Combobox)<string>/g, "<$1")
    .replace(/\b(tabIndex|colSpan|spellCheck)=/g, (attr) => attr.toLowerCase())
    .replace(/<(Input|InputGroupInput|InputGroupTextarea|Textarea)\s[^>]+/g, (element) =>
      element.replace(/\b(autoComplete|maxLength|readOnly)\b/g, (attr) => attr.toLowerCase()).replace("aria-invalid ", 'aria-invalid="true" '))
    .replaceAll("strokeWidth=", "stroke-width=")
    .replaceAll("strokeLinecap=", "stroke-linecap=")
    .replaceAll("strokeLinejoin=", "stroke-linejoin=")
    .replaceAll("createSignal(() => ", "createSignal(")
    .trim()
  return code.includes("ComponentProps<") ? `import type { ComponentProps } from "@solidjs/web"\n${code}` : code
}

function exampleTabs(slug, file, react) {
  const vue = hasVue(slug) ? benchExample("vue", slug, file) : null
  const svelte = hasSvelte(slug) ? benchExample("svelte", slug, file) : null
  const solid = solidOn ? solidExample(slug, file, react) : null
  const original = `src/examples/${slug}/${file}`
  const source = fs.existsSync(path.join(root, original)) ? original : `frameworks/bench/examples/react/${slug}/${file}`
  const web = webExample(slug, file, read(source))
  return frameworkTabs(fence("tsx", react), vue ? fence("vue", vue) : null, svelte ? fence("svelte", svelte) : null, solid ? fence("tsx", solid) : null, fence("html", web.code))
}

function motionTabs(slug, root) {
  const snippet = speedSnippet(slug, root)
  const vue = slug === "agent-pointer"
    ? '<AgentPointer :controller="pointer" speed="fast" />'
    : slug === "preferences" ? '<PreferenceSwitcher :preference="view" speed="fast" />' : snippet
  return frameworkTabs(
    fence("tsx", snippet),
    hasVue(slug) && (slug === "agent-pointer" || hasSvelte(slug)) ? fence("vue", vue) : null,
    hasSvelte(slug) ? fence("svelte", snippet) : null,
    solidOn ? fence("tsx", snippet) : null,
    fence("html", `<kf-${slug} example="demo" style="--kf-speed: 0.7"></kf-${slug}>`),
  )
}

const slugs = fs
  .readdirSync(path.join(root, "src/components/ui"))
  .map((f) => f.replace(/\.tsx$/, ""))
  .filter((s) => fs.existsSync(path.join(root, "src/demos", `${s}.tsx`)))
  .sort()

// Preserve live pages while regenerating: deleting/readding them makes the dev docs loader briefly return 404.
for (const file of fs.readdirSync(out))
  if (file.endsWith(".mdx") && file !== "index.mdx" && !slugs.includes(file.slice(0, -4))) fs.rmSync(path.join(out, file))

const props = readProps(root, slugs)
const keyboard = fs.existsSync(path.join(root, "content/keyboard.json")) ? JSON.parse(read("content/keyboard.json")) : {}
const hookDocs = JSON.parse(read("content/prop-docs.json"))

/* The Hooks section. A hook's intro is its entry in prop-docs.json, else its own JSDoc; each field's
   description is its JSDoc, else its "hook.field" entry. An entry of null hides a hook or a field
   that is plumbing for the parts rather than something to call. A hook or field with no words fails
   the build, so a blank row never ships. */
function hookSections(slug, hooks) {
  const shown = hooks.filter((h) => hookDocs[h.name] !== null)
  if (!shown.length) return []
  const missing = []
  const out = ["## Hooks", ""]
  for (const h of shown) {
    const intro = hookDocs[h.name] ?? h.intro
    if (!intro) missing.push(h.name)
    out.push(`### ${h.name}`, "", intro ?? "", "")
    if (h.returns) out.push(`Returns \`${h.returns}\`.`, "")
    const rows = h.fields
      .filter((f) => hookDocs[`${h.name}.${f.name}`] !== null)
      .map((f) => {
        const description = f.description || hookDocs[`${h.name}.${f.name}`] || ""
        if (!description) missing.push(`${h.name}.${f.name}`)
        return { name: f.name, type: f.type, description, required: true }
      })
    if (rows.length) out.push(`<PropsTable rows={${JSON.stringify(rows)}} />`, "")
  }
  if (missing.length) throw new Error(`${slug}: hooks need words in content/prop-docs.json: ${missing.join(", ")}`)
  return out
}

/* One row per component for the UI SDK page: which UI SDK part it builds on, or UI SDK's core. */
const sdkRows = []

for (const slug of slugs) {
  const demo = read(`src/demos/${slug}.tsx`)
  const name = demo.match(/export const meta = \{\s*name:\s*"([^"]+)"/)?.[1] ?? slug
  const ui = read(`src/components/ui/${slug}.tsx`)
  const primitive = read(`src/components/primitives/${slug}.tsx`)
  const part = sdkPart[slug] ?? slug
  const sdk = primitive.includes(`"@ui-sdk/react/${part}"`) || (part !== slug && primitive.includes(`"@/components/primitives/${part}"`)) ? part : null
  /* A component UI SDK doesn't ship is defined on its core, in src/components/core/<slug>.ts. */
  const coreFile = `src/components/core/${slug}.ts`
  const core = fs.existsSync(path.join(root, coreFile)) ? read(coreFile) : null
  const onSdk = Boolean(sdk || core)
  const parts = exportsOf(ui)
  const moves = motion.components[slug] ?? []
  const description = descriptions[slug] ?? ""
  const lower = name.toLowerCase()
  const group = demo.match(/export const meta = \{\s*name:\s*"[^"]+",\s*group:\s*"([^"]+)"/)?.[1] ?? ""
  const seo = seoFor(slug, name, group, onSdk)
  const searchName = inSentence(seo ? (seoKeywords.pages[slug]?.name ?? name) : name)
  const animationName = `${searchName.charAt(0).toUpperCase()}${searchName.slice(1)} animation`

  const importLine = (from) => {
    const one = `import { ${parts.join(", ")} } from "${from}"`
    return one.length <= 96 ? one : `import {\n${parts.map((p) => `  ${p},`).join("\n")}\n} from "${from}"`
  }

  // The first question is this component's own (its moves), so no two pages carry the same questions.
  const faq = [
    seo
      ? {
          q: `Is there a free ${seo.keyword} component?`,
          a: `Yes. Keyframery's ${seo.lower} is free and MIT-licensed, for React, Vue, Svelte, Solid and Web Components. In a React shadcn project, add it with \`npx shadcn@latest add @keyframery/${slug}\`. It reads your shadcn theme tokens and animates in plain CSS by default, or with Motion (motion.dev) if you install \`@keyframery/${slug}-motion\`.`,
        }
      : null,
    seo && shadcnLacks.has(slug)
      ? {
          q: `Does shadcn/ui have ${/^[aeiou]/.test(seo.lower) ? "an" : "a"} ${seo.lower}?`,
          a: `No, shadcn/ui doesn't ship one. This ${seo.lower} installs into a shadcn project with the shadcn CLI and uses the same colour tokens, so it matches your theme in light and dark.`,
        }
      : null,
    moves.length
      ? {
          // "<x> animation" is how people search (title pilot, 7 Dec); since 9 Dec every page asks it this way.
          q: `How does the ${searchName} animation work?`,
          a: moves.map(([m, text]) => `${m}: ${text.replace(/\.?$/, ".")}`).join(" "),
        }
      : null,
    {
      q: `Do I need Motion or Framer Motion for the animated ${name}?`,
      a: `No. The default install moves in plain CSS, so there is nothing to install besides the component${onSdk ? " and UI SDK" : ""}. If your app already uses Motion (motion.dev), install @keyframery/${slug}-motion instead: the same component, the same five motion styles, run by Motion.`,
    },
    sdk
      ? {
          q: `Can I keep my own styling and only take the motion?`,
          a: `Yes. Import from \`@/components/keyframery/primitives/${slug}\` instead. It has the same parts and props as \`@ui-sdk/react/${sdk}\` and adds motion only.`,
        }
      : null,
    core
      ? {
          q: `UI SDK has no ${lower}. How is this one built on UI SDK?`,
          a: `Its behaviour is one definition written with UI SDK's core (\`definePrimitive\`), in \`components/keyframery/core/${slug}-core.ts\`. Its parts are rendered by UI SDK's adapter, so they take \`render\`, state-based class names and \`data-slot\`, like every UI SDK component.`,
        }
      : null,
    { q: `What happens to the ${name} when someone turns on reduced motion?`, a: "Nothing moves. State changes happen at once, or with a short fade." },
  ].filter(Boolean)

  const sourceUsage = `src/examples/${slug}/usage.tsx`
  const usageFile = fs.existsSync(path.join(root, sourceUsage)) ? sourceUsage : `frameworks/bench/examples/react/${slug}/usage.tsx`
  const usage = fs.existsSync(path.join(root, usageFile)) ? exampleCode(read(usageFile)) : null
  const tree = usage ? anatomy(usage, new Set(parts)) : null
  const exampleFiles = fs.existsSync(path.join(root, "src/examples", slug))
    ? fs.readdirSync(path.join(root, "src/examples", slug)).filter((f) => /^\d+-[\w-]+\.tsx$/.test(f)).sort()
    : []
  const api = props[slug]
  const keys = keyboard[slug] ?? []
  const deps = registryItem(slug)
  const examplesUse = slug === "agent-pointer" ? ["input", "form", "select"] : []
  const installSlugs = [slug, ...examplesUse]
  const notesFile = `content/pending/${slug}.mdx`
  const notes = fs.existsSync(path.join(root, notesFile)) ? read(notesFile).trim() : ""

  const page = [
    "---",
    `title: ${yaml(name)}`,
    `heading: ${yaml(seo ? seo.h1 : onSdk ? `Animated ${name} for UI SDK` : `Animated ${name}`)}`,
    ...(seo ? [`seoTitle: ${yaml(seo.title)}`, `seoLead: ${yaml(seo.lead)}`] : []),
    `description: ${yaml(description)}`,
    ...(seoDescriptions[slug] ? [`seoDescription: ${yaml(seoDescriptions[slug])}`] : []),
    `component: ${yaml(slug)}`,
    "faq:",
    ...faq.flatMap(({ q, a }) => [`  - q: ${yaml(q)}`, `    a: ${yaml(a)}`]),
    "---",
    "",
    ...(seo ? [`${seo.lead}${onSdk ? " It is one of Keyframery's [UI SDK components](/docs/ui-sdk), so AI agents can read it and use it too." : ""}`, ""] : []),
    `<ComponentPreview slug="${slug}" source={${JSON.stringify(example(slug))}} />`,
    "",
    ...(notes ? [notes, ""] : []),
    "## Installation",
    "",
    `<Install data={${JSON.stringify(installData(slug, { onSdk, core, deps, installSlugs, examplesUse }))}}>`,
    "",
    "<Steps>",
    "<Step>",
    "",
    "**Install the dependencies**",
    "",
    fence("npm", `npm install ${deps.npm.join(" ")}`),
    "",
    "</Step>",
    "<Step>",
    "",
    "**Add the motion tokens**",
    "",
    "Copy the [motion tokens](/docs/installation/manual#add-the-motion-tokens) into your global CSS, and this file into `lib/keyframery.tsx`. Every component shares them.",
    "",
    "<Accordions>",
    '<Accordion title="lib/keyframery.tsx">',
    "",
    '<RegistryCode registry="motion" file="lib/keyframery.tsx" lang="tsx" />',
    "",
    "</Accordion>",
    "</Accordions>",
    "",
    "</Step>",
    ...(deps.local.length
      ? ["<Step>", "", "**Add what it builds on**", "", manualDeps(deps.local), "", "</Step>"]
      : []),
    ...(examplesUse.length
      ? ["<Step>", "", "**Add the example components**", "", `Install ${examplesUse.map(depLink).join(", ")} to use the preview and examples on this page.`, "", "</Step>"]
      : []),
    "<Step>",
    "",
    "**Copy the component**",
    "",
    "<Accordions>",
    `<Accordion title="components/keyframery/${slug}.tsx">`,
    "",
    `<RegistryCode registry="${slug}" file="components/keyframery/${slug}.tsx" lang="tsx" />`,
    "",
    "</Accordion>",
    `<Accordion title="components/keyframery/primitives/${slug}.tsx">`,
    "",
    `<RegistryCode registry="${slug}" file="components/keyframery/primitives/${slug}.tsx" lang="tsx" />`,
    "",
    "</Accordion>",
    ...(core ? [`<Accordion title="components/keyframery/core/${slug}-core.ts">`, "", `<RegistryCode registry="${slug}" file="components/keyframery/core/${slug}-core.ts" lang="ts" />`, "", "</Accordion>"] : []),
    ...deps.coreHelpers.flatMap((name) => [`<Accordion title="components/keyframery/core/${name}-core.ts">`, "", `<RegistryCode registry="${slug}" file="components/keyframery/core/${name}-core.ts" lang="ts" />`, "", "</Accordion>"]),
    "</Accordions>",
    "",
    "</Step>",
    "<Step>",
    "",
    "**Check the import paths**",
    "",
    "The files import from `@/components/keyframery/…` and `@/lib/…`. Change those if your project's aliases differ.",
    "",
    "</Step>",
    "</Steps>",
    "",
    "</Install>",
    "",
    "## Usage",
    "",
    exampleTabs(slug, "usage.tsx", usage ?? importLine(`@/components/keyframery/${slug}`)),
    "",
    ...(dateSlugs.includes(slug)
      ? [
          '<Callout title="Next.js with cacheComponents">',
          "",
          `The ${lower} reads today's date while it renders. With \`cacheComponents\` turned on, render it inside \`<Suspense>\` after \`await connection()\`. [See the fix](/docs/troubleshooting#nextjs-stops-with-unstable-value-datenow).`,
          "",
          "</Callout>",
          "",
        ]
      : []),
    ...(tree && tree.split("\n").length > 2
      ? ["### Anatomy", "", "How the parts fit together:", "", fence("text", tree), ""]
      : []),
    ...(exampleFiles.length
      ? [
          "## Examples",
          "",
          ...exampleFiles.flatMap((f) => {
            const code = read(`src/examples/${slug}/${f}`)
            const { title, about } = exampleHeader(code)
            const key = `${slug}/${f.replace(/^\d+-|\.tsx$/g, "")}`
            return [`### ${title}`, "", ...(about ? [about, ""] : []), `<ExamplePreview name="${key}">`, "", exampleTabs(slug, f, exampleCode(code)), "", "</ExamplePreview>", ""]
          }),
        ]
      : []),
    ...(moves.length
      ? [
          // Named the way people search ("tooltip animation", "checkbox animation"); [#motion] keeps the old anchor.
          `## ${animationName} [#motion]`,
          "",
          `Every move below runs in plain CSS, so there is no animation library to install.`,
          "",
          "| Move | What you see |",
          "| --- | --- |",
          ...moves.map(([m, text]) => `| **${m}** | ${text} |`),
          "",
          `Timing and springiness follow the [motion style](/docs/motion-styles) you set. To change how fast this ${lower} moves, pass \`speed\`:`,
          "",
          motionTabs(slug, rootPart(slug, api)),
          "",
          '`"fast"` is 0.6×, `"slow"` 1.4×, and a number sets the multiplier. With reduced motion turned on, nothing moves: changes happen at once or with a short fade.',
          "",
        ]
      : []),
    ...(theming[slug]?.length
      ? [
          "## Theming",
          "",
          "Set these CSS variables on the component or a parent. Leave them unset to follow the light and dark theme. The open Customize panel below the preview lets you try these settings.",
          "",
          "| Variable | What it changes | Default |",
          "| --- | --- | --- |",
          ...theming[slug].map(([name, description, fallback]) => `| \`${name}\` | ${description.replaceAll("|", "\\|")} | ${fallback.replaceAll("|", "\\|")} |`),
          "",
        ]
      : []),
    "## API reference",
    "",
    sdk
      ? `Every part takes \`className\` and \`children\`. Parts from UI SDK also take \`render\`, to draw your own element, and a function of their state for \`className\` and \`style\`. Props not listed here are in the [UI SDK ${sdk === slug ? lower : sdk} reference](https://ui-sdk.dev/docs/components/${sdk}).`
      : core
        ? "Every part takes `className` and `children`, along with the props of the element it renders. The parts are rendered by UI SDK, so they also take `render`, to draw your own element, and a function of their state for `className` and `style`."
        : "Every part takes `className` and `children`, along with the props of the element it renders.",
    "",
    ...apiSections(api, usageOrder(tree)),
    ...hookSections(slug, api.hooks),
    ...(keys.length
      ? ["## Keyboard", "", "| Key | What it does |", "| --- | --- |", ...keys.map(([k, what]) => `| ${k.split(" + ").map((x) => `<kbd>${x}</kbd>`).join(" + ")} | ${what} |`), ""]
      : []),
    "## Accessibility",
    "",
    sdk
      ? `Keyboard, focus and screen-reader behaviour come from UI SDK and are not changed. More in [Accessibility](/docs/accessibility).`
      : core
        ? `Roles, keyboard and focus are declared on the component's UI SDK primitive, and state is announced through the matching ARIA attributes. More in [Accessibility](/docs/accessibility).`
        : `Focus is visible on every interactive part, and state is announced through the matching ARIA attributes. More in [Accessibility](/docs/accessibility).`,
    "",
    ...(core
      ? [
          "## Built on UI SDK's core",
          "",
          `UI SDK doesn't ship a ${lower}, so this one is defined with its core: one \`definePrimitive\` in \`components/keyframery/core/${slug}-core.ts\`, with no React in it. UI SDK's adapters can render that same definition in Vue, Svelte, Solid and web components. To keep your own styling and take only the motion, import from \`@/components/keyframery/primitives/${slug}\`.`,
          "",
        ]
      : []),
    ...(sdk
      ? [
          "## Swap the import",
          "",
          `Already using UI SDK's ${sdk === slug ? lower : sdk} with your own styles? Keep your markup and change one line. The primitive adds motion and nothing else.`,
          "",
          fence(
            "tsx",
            `// Before\nimport { … } from "@ui-sdk/react/${sdk}"\n\n// After: same parts, same props, now animated\nimport { … } from "@/components/keyframery/primitives/${slug}"`,
          ),
          "",
          "If you use shadcn/ui, see [which Tailwind classes also work on UI SDK parts](/blog/ui-sdk-with-shadcn#which-shadcn-classes-work-on-ui-sdk-parts).",
          "",
        ]
      : []),
  ].join("\n")

  if (onSdk) sdkRows.push({ slug, name, sdk, vue: hasVue(slug), svelte: hasSvelte(slug) })

  const destination = path.join(out, `${slug}.mdx`)
  if (!fs.existsSync(destination) || fs.readFileSync(destination, "utf8") !== page) fs.writeFileSync(destination, page)
}

console.log(`docs: ${slugs.length} component pages -> content/docs/components`)

/* The UI SDK page lists every component with the UI SDK part it is built on. Written between MDX
   comment markers, like the manual installation page, so the hand-written text around it stays. */
{
  const uiSdkPage = path.join(root, "content/docs/ui-sdk.mdx")
  const also = (r) => [r.vue ? "Vue" : null, r.svelte ? "Svelte" : null, solidOn ? "Solid" : null, webOn ? "Web Components" : null].filter(Boolean).join(", ") || "React only"
  const link = (r) => `[${r.name}](/docs/components/${r.slug})`
  const blocks = {
    "ui-sdk-parts": [
      "| Component | UI SDK part | Also in |",
      "| --- | --- | --- |",
      ...sdkRows.filter((r) => r.sdk).map((r) => `| ${link(r)} | [\`${r.sdk}\`](https://ui-sdk.dev/docs/react/components/${r.sdk}) | ${also(r)} |`),
    ].join("\n"),
    "ui-sdk-core": [
      "| Component | Also in |",
      "| --- | --- |",
      ...sdkRows.filter((r) => !r.sdk).map((r) => `| ${link(r)} | ${also(r)} |`),
    ].join("\n"),
  }
  const current = fs.readFileSync(uiSdkPage, "utf8")
  let next = current
  for (const [name, body] of Object.entries(blocks)) {
    const startMark = `{/* ${name}:start (written by scripts/build-docs.mjs) */}`
    const endMark = `{/* ${name}:end */}`
    const from = next.indexOf(startMark)
    const to = next.indexOf(endMark)
    if (from === -1 || to < from) throw new Error(`content/docs/ui-sdk.mdx lost its ${name} markers`)
    next = next.slice(0, from) + `${startMark}\n\n${body}\n\n` + next.slice(to)
  }
  if (next !== current) fs.writeFileSync(uiSdkPage, next)
  console.log(`docs: ${sdkRows.length} UI SDK components -> content/docs/ui-sdk.mdx`)
}

/* Fumadocs loads every MDX file in content/docs and reads its sidebar order from static JSON.
   Generate the guide and its sidebar entry only when Svelte docs are enabled. */
const svelteGuide = path.join(root, "content/docs/installation/svelte.mdx")
const installationMeta = path.join(root, "content/docs/installation/meta.json")
const installation = JSON.parse(fs.readFileSync(installationMeta, "utf8"))
if (svelteOn) {
  fs.copyFileSync(path.join(root, "content/framework-guides/svelte.mdx"), svelteGuide)
  if (!installation.pages.includes("svelte")) {
    installation.pages.splice(installation.pages.indexOf("vue") + 1, 0, "svelte")
    fs.writeFileSync(installationMeta, JSON.stringify(installation, null, 2) + "\n")
  }
  console.log("docs: Svelte guide -> content/docs/installation/svelte.mdx")
} else {
  fs.rmSync(svelteGuide, { force: true })
  if (installation.pages.includes("svelte")) {
    installation.pages = installation.pages.filter((page) => page !== "svelte")
    fs.writeFileSync(installationMeta, JSON.stringify(installation, null, 2) + "\n")
  }
}

/* Generated blocks on the manual installation page: the dependency line, the full motion CSS and the
   shared helpers file. Written from the registry and the source, so a manual install always gets what
   the CLI installs. Each block sits between MDX comment markers named "<name>:start" and "<name>:end". */
const motionJson = path.join(root, "public/r/motion.json")
if (fs.existsSync(motionJson)) {
  const manual = path.join(root, "content/docs/installation/manual.mdx")
  const sdk = JSON.parse(read("package.json")).dependencies
  const blocks = {
    "sdk-install": fence("npm", `npm install @ui-sdk/core@${sdk["@ui-sdk/core"]} @ui-sdk/react@${sdk["@ui-sdk/react"]} clsx tailwind-merge`),
    "motion-css": fence("css", motionCss(JSON.parse(fs.readFileSync(motionJson, "utf8")).css)),
    "keyframery-lib": ["<Accordions>", '<Accordion title="lib/keyframery.tsx">', "", '<RegistryCode registry="motion" file="lib/keyframery.tsx" lang="tsx" />', "", "</Accordion>", "</Accordions>"].join("\n"),
  }
  const current = fs.readFileSync(manual, "utf8")
  let next = current
  for (const [name, body] of Object.entries(blocks)) {
    const startMark = `{/* ${name}:start (written by scripts/build-docs.mjs) */}`
    const endMark = `{/* ${name}:end */}`
    const from = next.indexOf(startMark)
    const to = next.indexOf(endMark)
    if (from === -1 || to < from) throw new Error(`content/docs/installation/manual.mdx lost its ${name} markers`)
    next = next.slice(0, from) + `${startMark}\n\n${body}\n\n` + next.slice(to)
  }
  if (next !== current) fs.writeFileSync(manual, next)
  console.log("docs: dependencies, motion CSS and lib/keyframery.tsx -> content/docs/installation/manual.mdx")
}
