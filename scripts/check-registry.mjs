// Validate the distributable registry, including core files and recursive local dependencies.
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { isDeepStrictEqual } from "node:util"
import { template } from "../site/lib/templates.ts"
import { buildSvelteItems } from "./frameworks/build-registry-svelte.mjs"

const root = path.resolve(import.meta.dirname, "..")
const registry = JSON.parse(fs.readFileSync(path.join(root, "registry.json"), "utf8"))
const items = new Map(registry.items.map((item) => [item.name, item]))
const slugs = fs.readdirSync(path.join(root, "src/components/ui")).filter((file) => file.endsWith(".tsx")).map((file) => file.slice(0, -4))
const sdk = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).dependencies
const askRoute = "app/api/ask/route.ts"
/* Where the shadcn CLI installs a file. Component and lib paths stay relative to the project's aliases. */
function installedAt(file) {
  assert.ok(!file.target, `${file.path} has a target; the CLI would install it outside app/ or resources/js/`)
  return file.path.replace(/^registry\//, "")
}
for (const item of registry.items) for (const file of item.files ?? []) {
  if (["backroom", "frontdesk"].includes(item.name.replace(/-motion$/, "")) && file.target && /^app\/api\/ask\/(templates\/)?[a-z-]+\.ts$/.test(file.target)) {
    assert.equal(file.type, "registry:page")
    assert.equal(file.path, `registry/templates/${item.name.replace(/-motion$/, "")}/${file.target}`)
    continue
  }
  installedAt(file)
  /* A Motion item's own files sit under registry/motion/<slug>/, beside the CSS ones they shadow; the
     build writes their public/r paths back to registry/components, so both install at the same place. */
  const motion = item.name.endsWith("-motion") && item.name !== "all-motion" ? `(motion/${item.name.slice(0, -7)}/)?` : ""
  assert.match(file.path, new RegExp(`^registry/${motion}(components|lib)/`), `${file.path} must sit under registry/components or registry/lib`)
}
/* Every component with a Motion primitive has a <slug>-motion item that installs the Motion primitive at
   the CSS primitive's path. */
for (const slug of slugs) assert.ok(items.has(`${slug}-motion`), `Missing registry item ${slug}-motion`)
for (const file of fs.readdirSync(path.join(root, "src/components/motion/primitives")).filter((f) => f.endsWith(".tsx"))) {
  const slug = file.slice(0, -4)
  const generated = JSON.parse(fs.readFileSync(path.join(root, "public/r", `${slug}-motion.json`), "utf8"))
  assert.ok(generated.files.some((f) => installedAt(f) === `components/keyframery/primitives/${slug}.tsx`), `${slug}-motion does not install its primitive at components/keyframery/primitives/${slug}.tsx`)
  assert.ok(generated.registryDependencies.some((d) => d.endsWith("motion-engine")), `${slug}-motion does not depend on motion-engine`)
}
for (const slug of slugs) {
  const item = items.get(slug)
  assert.ok(item, `Missing registry component ${slug}`)
  assert.ok(item.description, `Missing description ${slug}`)
  const generated = JSON.parse(fs.readFileSync(path.join(root, "public/r", `${slug}.json`), "utf8"))
  const targets = new Set(item.files.map(installedAt))
  assert.ok(targets.has(`components/keyframery/${slug}.tsx`), `Missing styled file for ${slug}`)
  assert.ok(targets.has(`components/keyframery/primitives/${slug}.tsx`), `Missing primitive for ${slug}`)
  const core = fs.existsSync(path.join(root, "src/components/core", `${slug}.ts`))
  if (core) assert.ok(targets.has(`components/keyframery/core/${slug}-core.ts`), `Missing core definition for ${slug}`)
  for (const file of generated.files) {
    const relative = installedAt(file).replace("components/keyframery/", "").replace(/^core\/(.+)-core\.ts$/, "core/$1.ts")
    const original = relative.startsWith("core/") || relative.startsWith("primitives/") ? `src/components/${relative}` : `src/components/ui/${relative}`
    const current = fs.readFileSync(path.join(root, original), "utf8")
      .replaceAll('"@/components/primitives/', '"@/components/keyframery/primitives/')
      .replace(/"@\/components\/core\/([a-z0-9-]+)"/g, '"@/components/keyframery/core/$1-core"')
      .replaceAll('"@/components/ui/', '"@/components/keyframery/')
    assert.equal(file.content, current, `${slug} registry contains stale ${original}; regenerate it`)
  }
  const source = generated.files.map((file) => file.content).join("\n")
  assert.ok(!/"@\/components\/(ui|primitives|core)\//.test(source), `Source alias was not rewritten in ${slug}`)
  if (/\bfrom ["']@ui-sdk\//.test(source)) {
    for (const name of ["@ui-sdk/core", "@ui-sdk/react"]) assert.ok(item.dependencies.includes(`${name}@${sdk[name]}`), `${slug} does not pin ${name}`)
  }
  for (const dependency of item.registryDependencies) {
    if (dependency.startsWith("@keyframery/")) assert.ok(items.has(dependency.slice(12)), `${slug} refers to missing ${dependency}`)
  }
  for (const match of source.matchAll(/"@\/components\/keyframery\/(?:primitives\/|core\/)?([a-z-]+)"/g)) {
    const dependency = match[1].replace(/-core$/, "")
    /* A helper of the component's own (core/<slug>-<name>) ships in the item itself. */
    const shipsItself = item.files.some((file) => file.path.endsWith(`/core/${dependency}-core.ts`))
    if (dependency !== slug && !shipsItself) assert.ok(item.registryDependencies.includes(`@keyframery/${dependency}`), `${slug} does not install its ${dependency} dependency`)
  }
}
const all = items.get("all").registryDependencies
assert.equal(slugs.filter((slug) => all.includes(`@keyframery/${slug}`)).length, slugs.length)

/* Templates. An installed template runs in someone else's project, which has none of this site's
   files: a photo or logo left as a path on this site (/demo/…) is a broken image there. */
const templateDirs = fs.readdirSync(path.join(root, "src/templates"), { withFileTypes: true }).filter((entry) => entry.isDirectory())
const templates = templateDirs.flatMap(({ name }) => {
  if (!template(name)?.draft) return [name]
  assert.ok(!items.has(name), `Draft template ${name} must stay out of the registry`)
  return []
})
for (const slug of templates) {
  assert.ok(items.get(slug), `Missing registry template ${slug}`)
  const generated = JSON.parse(fs.readFileSync(path.join(root, "public/r", `${slug}.json`), "utf8"))
  for (const file of generated.files) {
    const local = file.content.replace(/\/\*\*[^]*?\*\//g, "").match(/["'`]\/demo\/[^"'`\s]*/)
    assert.ok(!local, `${slug}/${path.basename(file.path)} points at a file on this site: ${local?.[0]}`)
    assert.ok(!/"@\/components\/(ui|primitives|core)\//.test(file.content), `Source alias was not rewritten in ${slug}/${path.basename(file.path)}`)
  }
  for (const dependency of generated.registryDependencies ?? []) {
    if (dependency.startsWith("@keyframery/")) assert.ok(items.has(dependency.slice(12)), `${slug} refers to missing ${dependency}`)
  }
  if (slug === "backroom" || slug === "frontdesk") {
    const route = generated.files.find((file) => file.target === askRoute)
    assert.equal(route?.type, "registry:page", `${slug} must install an App Router endpoint`)
    assert.match(route.content, /from ["']\.\/template["']/)
    const server = generated.files.filter((file) => file.target?.startsWith("app/api/ask/"))
    const entries = server.filter((file) => file.target.startsWith("app/api/ask/templates/"))
    assert.deepEqual(entries.map((file) => file.target), [`app/api/ask/templates/${slug}.ts`])
    const defaultTemplate = server.find((file) => file.target === "app/api/ask/default-template.ts")
    assert.ok(defaultTemplate?.content.includes(`from "./templates/${slug}"`))
  }
}
const backroom = JSON.parse(fs.readFileSync(path.join(root, "public/r/backroom.json"), "utf8"))
for (const name of ["ai", "@ai-sdk/react"]) {
  assert.ok(backroom.dependencies.includes(`${name}@${sdk[name]}`), `Backroom must pin ${name}`)
}
for (const name of ["agent-pointer", "approval"]) {
  assert.ok(backroom.registryDependencies.includes(`@keyframery/${name}`), `Backroom must install ${name}`)
  assert.ok(fs.existsSync(path.join(root, "public/r", `${name}.json`)), `Missing generated ${name} registry item`)
}
const backroomMediaFiles = new Set(["account.tsx", "auth.tsx", "data.ts", "extras.ts"])
const hostedDemoUrl = /(["'`])https:\/\/keyframery\.com\/demo\/[^"'`\s]+/g
for (const file of backroom.files) {
  assert.doesNotMatch(file.content, /turnstile|ASK_DATABASE_URL|\bNEON_[A-Z0-9_]+\b|@neon\/ai-sdk-provider|recorded example/i, `Hosted Ask leaked into ${file.path}`)
  const name = path.basename(file.path)
  const sampleMedia = !file.target && backroomMediaFiles.has(name)
    ? fs.readFileSync(path.join(root, "src/templates/backroom", name), "utf8").match(/(["'`])\/demo\/[^"'`\s]+/g) ?? []
    : []
  assert.deepEqual(file.content.match(hostedDemoUrl) ?? [], sampleMedia.map((url) => url.replace("/demo/", "https://keyframery.com/demo/")), `Unexpected sample media in ${file.path}`)
  assert.doesNotMatch(file.content.replace(hostedDemoUrl, ""), /https?:\/\/(?:www\.)?keyframery\.com(?!\/docs(?:\/|["'`]))/i, `Hosted URL leaked into ${file.path}`)
}
assert.ok(!backroom.files.some((file) => file.path.endsWith("/demo-assets.ts")), "Backroom must not embed sample media")
console.log(`Registry: ${slugs.length} installable components and ${templates.length} templates verified; core files, aliases, pinned SDK versions, local dependencies and template assets complete.`)

const svelte = buildSvelteItems()
const svelteSlugs = [...svelte.values()].filter((item) => item.type === "registry:component").map((item) => item.name)
const vue = JSON.parse(fs.readFileSync(path.join(root, "public/r/vue/registry.json"), "utf8"))
const vueSlugs = vue.items.filter((item) => item.type === "registry:component").map((item) => item.name)
/* The CLIs install Tailwind's transition defaults from cssVars.theme, separately from CSS. */
for (const framework of ["vue", "svelte"]) {
  const motion = JSON.parse(fs.readFileSync(path.join(root, "public/r", framework, "motion.json"), "utf8"))
  assert.deepEqual(motion.cssVars?.theme, items.get("motion").cssVars.theme, `${framework} installs different transition defaults`)
}

/* Hand templates must attach the shared Motion recipe to the actual SDK part after its CSS move is removed. */
for (const [slug, file, effect] of [
  ["date-picker", "date-picker-content", "presence"],
  ["menubar", "_menu-sheet", "presence"],
  ...["first", "last", "next", "previous"].map((step) => ["pagination", `pagination-${step}`, "press"]),
  ["segmented-control", "segmented-control-item", "press"],
]) {
  const part = (item) => svelte.get(item).files.find((f) => f.path.endsWith(`/${file}.svelte`)).content
  const motion = part(`${slug}-motion`)
  assert.ok(motion.includes(`kf.${effect}(`), `${file} lost its ${effect} recipe`)
  assert.match(motion, /\{@attach move\(moves\)\}/, `${file} does not run its moves`)
  assert.doesNotMatch(part(slug), /keyframery-motion|@@(?:MOVES|ATTACH)/, `${file} must remain CSS-only by default`)
}
const cssOnly = (list) => list.filter((name) => !name.endsWith("-motion")).toSorted()
assert.deepEqual(cssOnly(svelteSlugs), cssOnly(vueSlugs), "Svelte must install the same component catalog as Vue")
/* Every component has a Motion install in each framework, and a Motion install depends only on Motion
   installs of other components: a CSS one would put its CSS primitive back over the Motion one. */
const motionOf = (list) => list.filter((name) => name.endsWith("-motion")).map((name) => name.slice(0, -7)).toSorted()
assert.deepEqual(motionOf(vueSlugs), cssOnly(vueSlugs), "Every Vue component needs a Motion install")
assert.deepEqual(motionOf(svelteSlugs), cssOnly(svelteSlugs), "Every Svelte component needs a Motion install")
for (const item of [...registry.items, ...vue.items, ...svelte.values()].filter((i) => i.name.endsWith("-motion") && i.name !== "all-motion")) {
  const css = (item.registryDependencies ?? []).filter((d) => slugs.includes(d.replace(/^@keyframery\//, "").replace(/^.*\//, "").replace(/\.json$/, "")))
  assert.deepEqual(css, [], `${item.name} depends on CSS installs: ${css.join(", ")}`)
}

const backroomVueDir = path.join(root, "frameworks/templates/vue/backroom")
const backroomVue = JSON.parse(fs.readFileSync(path.join(root, "public/r/vue/backroom.json"), "utf8"))
assert.equal(backroomVue.type, "registry:block")
assert.ok(vue.items.some((item) => item.name === "backroom" && item.type === backroomVue.type), "The Vue index must list Backroom")
const backroomSources = fs.readdirSync(backroomVueDir, { recursive: true }).filter((file) => /\.(vue|ts|css)$/.test(file)).sort()
assert.deepEqual(backroomVue.files.map((file) => file.path), backroomSources.map((file) => `registry/components/backroom/${file}`))
const vueTestDeps = JSON.parse(fs.readFileSync(path.join(root, "frameworks/test/vue/package.json"), "utf8")).dependencies
for (const name of ["@ui-sdk/core", "@ui-sdk/vue"]) {
  assert.ok(backroomVue.dependencies.includes(`${name}@${vueTestDeps[name]}`), `Vue Backroom must pin ${name}`)
}
const backroomVueDeps = new Set()
for (const [index, file] of backroomVue.files.entries()) {
  assert.equal(file.type, "registry:component")
  const source = fs.readFileSync(path.join(backroomVueDir, backroomSources[index]), "utf8")
  assert.equal(file.content, source.replace(/(["'`])\/demo\//g, "$1https://keyframery.com/demo/"), `${file.path} is stale`)
  for (const match of source.matchAll(/["']@\/components\/keyframery\/([\w-]+)["']/g)) backroomVueDeps.add(match[1])
}
for (const dependency of backroomVueDeps) assert.ok(vueSlugs.includes(dependency), `Vue Backroom imports missing ${dependency}`)
assert.deepEqual(backroomVue.registryDependencies, ["motion", ...[...backroomVueDeps].sort()].map((slug) => `https://keyframery.com/r/vue/${slug}.json`))
console.log(`Registry (Vue): Backroom includes ${backroomSources.length} files and ${backroomVueDeps.size} components.`)

const svelteBackroom = svelte.get("backroom")
assert.equal(svelteBackroom.type, "registry:block")
assert.ok(svelteBackroom.files.some((file) => file.target === "backroom/backroom.svelte"), "Missing Svelte Backroom entry point")
for (const file of svelteBackroom.files) {
  assert.ok(file.target.startsWith("backroom/"), `Unexpected Backroom install target ${file.target}`)
  assert.ok(!/["'`]\/demo\//.test(file.content), `Unexpected local demo asset in ${file.path}`)
}
for (const dependency of svelteBackroom.registryDependencies) {
  if (dependency === "utils") continue
  const slug = new URL(dependency).pathname.split("/").at(-1).replace(/\.json$/, "")
  assert.ok(svelte.has(slug), `Backroom refers to missing Svelte item ${dependency}`)
}
for (const [name, expected] of svelte) {
  const filename = path.join(root, "public/r/svelte", `${name}.json`)
  assert.ok(fs.existsSync(filename), `Missing Svelte registry item ${name}; run node scripts/frameworks/build-registry-svelte.mjs`)
  const actual = JSON.parse(fs.readFileSync(filename, "utf8"))
  const actualFiles = new Set(actual.files?.map((file) => file.path))
  for (const file of expected.files ?? []) {
    assert.ok(actualFiles.has(file.path), `Svelte registry item ${name} is missing ${file.path}`)
  }
  assert.ok(isDeepStrictEqual(actual, expected), `Svelte registry item ${name} is stale; run node scripts/frameworks/build-registry-svelte.mjs`)
}
console.log(`Registry (Svelte): ${svelteSlugs.length} installable components, Backroom, motion, all and index verified; files, aliases, pinned SDK versions and local dependencies complete.`)
