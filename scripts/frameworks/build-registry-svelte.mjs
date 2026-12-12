// Builds shadcn-svelte items for https://keyframery.com/r/svelte/<slug>.json.
// Run scripts/build-registry.mjs first to refresh the shared motion tokens.
import fs from "node:fs"
import path from "node:path"
import ts from "typescript"
import { svelteSlugs } from "./svelte-slugs.mjs"

const root = path.resolve(import.meta.dirname, "../..")
const sourceDir = path.join(root, "frameworks/svelte")
const schema = "https://shadcn-svelte.com/schema/registry-item.json"
const base = (process.env.KF_SVELTE_BASE ?? "https://keyframery.com/r/svelte").replace(/\/$/, "")
const itemsUrl = (slug) => `${base}/${slug}.json`
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const load = (file) => JSON.parse(read(file))

function importsOf(file, code) {
  if (file.endsWith(".css")) {
    const css = code.replace(/\/\*[\s\S]*?\*\//g, "")
    return [...css.matchAll(/@import\s+["']([^"']+)["']/g)].map((match) => match[1])
  }
  const scripts = file.endsWith(".svelte")
    ? [...code.matchAll(/<script\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/script>/g)].map((match) => match[1])
    : [code]
  return scripts.flatMap((script) => ts.preProcessFile(script).importedFiles.map((entry) => entry.fileName))
}

function packageName(specifier) {
  return specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/")
}

export function buildSvelteItems() {
  const { dependencies: sdk } = load("frameworks/test/svelte/package.json")
  const { dependencies: sharedDeps } = load("package.json")
  const pin = (name) => {
    if (name.startsWith("@ui-sdk/")) return `${name}@${sdk[name]}`
    if (name.startsWith("@tiptap/") || name === "shiki") return `${name}@${sharedDeps[name]}`
    return name
  }
  const descriptions = load("content/components.json")
  const files = new Map()
  const folders = new Map()

  function addFolder(folder, type, prefix, directory = path.join(sourceDir, folder)) {
    const names = fs.readdirSync(directory, { recursive: true }).map((name) => name.split(path.sep).join("/")).filter((name) => /\.(svelte|ts|css)$/.test(name)).sort()
    const keys = []
    for (const name of names) {
      // shadcn-svelte init provides cn. Keep the project's existing utils.
      if (folder === "_lib" && name === "utils.ts") continue
      const target = `${prefix}${name}`
      const key = type === "registry:lib" ? target : `components/${target}`
      const source = fs.readFileSync(path.join(directory, name), "utf8")
      files.set(key, {
        path: `registry/${type === "registry:lib" ? "lib/" : ""}${key}`,
        type,
        target,
        content: source,
        imports: importsOf(name, source),
      })
      keys.push(key)
    }
    folders.set(folder, keys)
  }

  for (const slug of [...svelteSlugs, "core"]) addFolder(slug, "registry:component", `keyframery/${slug}/`)
  addFolder("_lib", "registry:lib", "")
  addFolder("backroom", "registry:component", "backroom/", path.join(root, "frameworks/templates/svelte/backroom"))
  addFolder("frontdesk", "registry:component", "frontdesk/", path.join(root, "frameworks/templates/svelte/frontdesk"))

  function resolveImport(key, specifier) {
    const target = specifier.startsWith("$lib/")
      ? specifier.slice("$lib/".length)
      : path.posix.join(path.posix.dirname(key), specifier)
    const resolved = [target, target.replace(/\.js$/, ".ts"), `${target}.ts`, `${target}/index.ts`].find((candidate) => files.has(candidate))
    if (!resolved) throw new Error(`${key} imports missing file ${specifier}`)
    return resolved
  }

  function usesProjectUtils(key, specifier) {
    return specifier === "$lib/utils" || (files.get(key).type === "registry:lib" && specifier === "./utils")
  }

  // The CLI expands placeholders with components.json aliases. Spell out the ESM file name for
  // SvelteKit's #lib package imports, which need an extension even on extensionless source imports.
  function registrySource(key, code) {
    return code.replace(/(["'])(\$lib\/[^"'\n]+|\.\/utils)\1/g, (match, quote, specifier) => {
      if (usesProjectUtils(key, specifier)) return `${quote}$UTILS$.js${quote}`
      if (!specifier.startsWith("$lib/")) return match
      const target = resolveImport(key, specifier).replace(/\.ts$/, ".js")
      const alias = target.startsWith("components/")
        ? `$COMPONENTS$/${target.slice("components/".length)}`
        : `$LIB$/${target}`
      return `${quote}${alias}${quote}`
    })
  }

  const cleanFiles = (keys, rewrite = (content) => content) => [...keys].map((key) => {
    const { imports, content, ...file } = files.get(key)
    return { ...file, content: rewrite(registrySource(key, content)) }
  })

  function collect(slug) {
    const keys = new Set(folders.get(slug))
    const registryDependencies = new Set([itemsUrl("motion"), "utils"])
    const packages = new Set(["@ui-sdk/core", "@ui-sdk/svelte"])

    // Visit bundled core definitions recursively. Component directory imports use their own items.
    for (const key of keys) {
      for (const specifier of files.get(key).imports) {
        if (usesProjectUtils(key, specifier)) continue
        if (!specifier.startsWith(".") && !specifier.startsWith("$lib/")) {
          const name = packageName(specifier)
          if (name !== "svelte") packages.add(name)
          continue
        }
        const target = resolveImport(key, specifier)
        const targetSlug = target.match(/^components\/keyframery\/([^/]+)\//)?.[1]
        if (targetSlug === "core") keys.add(target)
        else if (targetSlug && targetSlug !== slug) registryDependencies.add(itemsUrl(targetSlug))
      }
    }

    const dependencies = [...packages].sort().map(pin)
    return { keys, dependencies, registryDependencies: [...registryDependencies] }
  }

  const components = svelteSlugs.map((slug) => {
    const { keys, dependencies, registryDependencies } = collect(slug)
    if (!keys.has(`components/keyframery/${slug}/index.ts`)) throw new Error(`${slug} has no component barrel`)
    return {
      $schema: schema,
      name: slug,
      type: "registry:component",
      title: slug.replace(/(^|-)(\w)/g, (_, separator, letter) => (separator ? " " : "") + letter.toUpperCase()),
      description: typeof descriptions[slug] === "string" ? descriptions[slug] : descriptions[slug]?.description,
      dependencies,
      registryDependencies,
      files: cleanFiles(keys),
    }
  })

  /* A template's core imports already arrive with the components it depends on. Ship each file once. */
  const templateFiles = (slug) => {
    const collected = collect(slug)
    const provided = new Set(components
      .filter((component) => collected.registryDependencies.includes(itemsUrl(component.name)))
      .flatMap((component) => component.files.map((file) => `components/${file.target}`)))
    for (const key of collected.keys) {
      if (key.startsWith("components/keyframery/core/") && provided.has(key)) collected.keys.delete(key)
    }
    for (const key of collected.keys) {
      if (key.startsWith("components/keyframery/core/")) throw new Error(`${slug} imports ${key}, which none of its components ship`)
    }
    return collected
  }
  const backroomFiles = templateFiles("backroom")
  const backroom = {
    $schema: schema,
    name: "backroom",
    type: "registry:block",
    title: "Backroom store admin",
    description: "A complete store admin with working orders, inventory, customers and more.",
    dependencies: backroomFiles.dependencies,
    registryDependencies: backroomFiles.registryDependencies,
    files: cleanFiles(backroomFiles.keys, (code) => code.replace(/(["'`])\/demo\//g, "$1https://keyframery.com/demo/")),
  }
  const frontdeskFiles = templateFiles("frontdesk")
  const frontdesk = {
    $schema: schema,
    name: "frontdesk",
    type: "registry:block",
    title: "Frontdesk SaaS and CRM admin",
    description: "A SaaS and CRM workspace with a working pipeline, billing, support, team and settings.",
    dependencies: frontdeskFiles.dependencies,
    registryDependencies: frontdeskFiles.registryDependencies,
    files: cleanFiles(frontdeskFiles.keys),
  }

  for (const key of folders.get("_lib")) {
    for (const specifier of files.get(key).imports) {
      if (usesProjectUtils(key, specifier)) continue
      if (specifier.startsWith(".") || specifier.startsWith("$lib/")) resolveImport(key, specifier)
    }
  }
  const reactMotion = load("public/r/motion.json")
  const motion = {
    $schema: schema,
    name: "motion",
    type: "registry:lib",
    title: "Motion",
    description: "Keyframery's five motion styles, speed settings, and Svelte KeyframeryProvider.",
    dependencies: ["clsx", "tailwind-merge"],
    registryDependencies: ["utils"],
    files: cleanFiles(folders.get("_lib")),
    cssVars: reactMotion.cssVars,
    css: reactMotion.css,
  }
  const all = {
    $schema: schema,
    name: "all",
    type: "registry:block",
    title: "All components",
    description: `Every Keyframery component for Svelte (${svelteSlugs.length}) and the motion tokens.`,
    registryDependencies: [itemsUrl("motion"), ...svelteSlugs.map(itemsUrl)],
    files: [],
  }
  /* ---- Keyframery 4.0: the Motion engine. Built last: the Motion files take the same install paths as
     the CSS ones, so they are laid over them only once every CSS item above has its content. ---- */
  const motionDir = path.join(root, "frameworks/svelte-motion")
  /* Every component has a Motion install (frameworks/svelte-motion holds all of them). Components it is
     built from arrive as their Motion installs too. */
  const motionSlugs = fs.existsSync(motionDir) ? svelteSlugs.filter((slug) => fs.existsSync(path.join(motionDir, slug))) : []
  const toMotion = new Map(svelteSlugs.map((slug) => [itemsUrl(slug), itemsUrl(`${slug}-motion`)]))
  const motionItems = []
  if (motionSlugs.length) {
    addFolder("motion-core", "registry:component", "keyframery/core/", path.join(motionDir, "core"))
    addFolder("motion-lib", "registry:lib", "", path.join(motionDir, "_lib"))
    /* Only the Motion moves and the attachment: svelte-motion/core also holds each component's own core, which
       ships with that component (as in React and Vue), never as part of the engine. */
    const engineKeys = new Set([...[...folders.get("motion-core")].filter((key) => /(^|\/)motion-[^/]*-core\.ts$/.test(key)), ...folders.get("motion-lib")])
    const { dependencies: shared } = load("package.json")
    motionItems.push({
      $schema: schema,
      name: "motion-engine",
      type: "registry:lib",
      title: "Motion engine",
      description: "Keyframery 4.0's Motion engine for Svelte: the shared moves run with Motion (motion.dev) on the same tokens and five motion styles, and the move attachment. Every <component>-motion item depends on it.",
      dependencies: [`motion@${shared.motion.replace(/^[\^~]/, "")}`],
      registryDependencies: [itemsUrl("motion")],
      files: cleanFiles(engineKeys),
    })
    for (const slug of motionSlugs) {
      addFolder(slug, "registry:component", `keyframery/${slug}/`, path.join(motionDir, slug))
      const { keys, dependencies, registryDependencies } = collect(slug)
      for (const key of keys) if (engineKeys.has(key)) keys.delete(key)
      const css = components.find((c) => c.name === slug)
      motionItems.push({
        ...css,
        name: `${slug}-motion`,
        title: `${css.title} (Motion)`,
        description: `${css.description} Includes Motion (motion.dev) for supported effects.`,
        /* motion itself arrives with motion-engine, pinned. */
        dependencies: dependencies.filter((d) => d !== "motion"),
        registryDependencies: [...registryDependencies.map((d) => toMotion.get(d) ?? d), itemsUrl("motion-engine")],
        files: cleanFiles(keys),
      })
    }
    motionItems.push({
      $schema: schema,
      name: "all-motion",
      type: "registry:block",
      title: "All components (Motion)",
      description: `Every Keyframery component for Svelte (${svelteSlugs.length}), on Motion (motion.dev) where a Motion version exists, and the motion tokens.`,
      registryDependencies: [itemsUrl("motion"), itemsUrl("motion-engine"), ...svelteSlugs.map((s) => itemsUrl(`${s}-motion`))],
      files: [],
    })
  }
  /* The same admins on Motion: the same files, with every component installed as its Motion version. */
  const onMotion = (item) => ({
    ...item,
    name: `${item.name}-motion`,
    title: `${item.title} (Motion)`,
    description: `${item.description} Includes Motion (motion.dev) for supported effects.`,
    registryDependencies: [...item.registryDependencies.map((d) => toMotion.get(d) ?? d), itemsUrl("motion-engine")],
  })
  const templatesOnMotion = motionSlugs.length ? [onMotion(backroom), onMotion(frontdesk)] : []
  const items = [motion, ...components, backroom, frontdesk, all, ...motionItems, ...templatesOnMotion]
  const index = {
    $schema: "https://shadcn-svelte.com/schema/registry.json",
    name: "keyframery",
    homepage: "https://keyframery.com/docs/installation/svelte",
    items: items.map(({ $schema, files, css, ...item }) => ({
      ...item,
      ...(files ? { files: files.map(({ content, ...file }) => file) } : {}),
    })),
  }
  return new Map([...items.map((item) => [item.name, item]), ["registry", index]])
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const outDir = path.resolve(root, process.argv[2] ?? "public/r/svelte")
  const items = buildSvelteItems()
  fs.mkdirSync(outDir, { recursive: true })
  for (const [name, item] of items) fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(item, null, 2) + "\n")
  console.log(`registry (svelte): ${svelteSlugs.length} components + Backroom + Frontdesk + motion + all -> ${path.relative(root, outDir)}`)
}
