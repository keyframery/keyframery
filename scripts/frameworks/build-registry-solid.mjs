// Build the Solid source registry. Walk actual imports, including lazy editor modules, so
// one installation never needs a source checkout or a React runtime.
import fs from "node:fs"
import path from "node:path"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../..")
const out = path.resolve(root, process.argv[2] ?? "public/r/solid")
const read = file => fs.readFileSync(path.join(root, file), "utf8")
const json = file => JSON.parse(read(file))
const components = json("site/lib/catalog.generated.json").entries.map(entry => entry.slug)
const templates = ["round", "backroom", "frontdesk"]
const versions = { ...json("package.json").dependencies, ...json("frameworks/test/solid/package.json").dependencies }
const base = "https://keyframery.com/r/solid/"
const prefix = "src/components/keyframery/"
const sources = "frameworks/solid/"
const core = "src/components/core/"
const blocks = "frameworks/templates/solid/"
const cache = new Map()

function moduleSource(target, motion) {
  const original = target.startsWith("core/") ? core + target.slice(5)
    : fs.existsSync(path.join(root, blocks, target)) ? blocks + target : sources + target
  const alternative = original.replace(/^frameworks\/solid\//, "frameworks/solid-motion/")
  const file = motion && fs.existsSync(path.join(root, alternative)) ? alternative : original
  if (cache.has(file)) return cache.get(file)
  let content = read(file)
  const packages = new Set()
  const imports = new Set()
  if (!file.endsWith(".css")) {
    const refs = ts.preProcessFile(content, true, true).importedFiles
    for (const { fileName: spec, pos, end } of refs.reverse()) {
      if (!spec.startsWith(".") && !spec.startsWith("@/")) {
        const pkg = spec.split("/").slice(0, spec.startsWith("@") ? 2 : 1).join("/")
        if (!versions[pkg] || pkg === "react" || pkg.endsWith("/react")) throw new Error(`Unexpected dependency ${spec} in ${file}`)
        // The adapter declares core as a peer. Pin the pair even for components that
        // never import core directly, so a fresh install cannot pull a later beta.
        if (pkg === "@ui-sdk/solid") packages.add("@ui-sdk/core@" + versions["@ui-sdk/core"])
        if (pkg !== "solid-js" && pkg !== "@solidjs/web") packages.add(pkg + "@" + versions[pkg])
        continue
      }
      const from = spec.startsWith("@/") ? "src/" + spec.slice(2) : path.posix.join(path.posix.dirname(original), spec)
      const dest = from.startsWith(core) ? "core/" + from.slice(core.length)
        : from.startsWith(prefix) ? from.slice(prefix.length)
        : from.startsWith(sources) ? from.slice(sources.length)
        : from.startsWith(blocks) ? from.slice(blocks.length) : null
      if (!dest) throw new Error(`Unsupported import ${spec} in ${file}`)
      const local = path.posix.relative(path.posix.dirname(target), dest)
      const replacement = local.startsWith(".") ? local : "./" + local
      content = content.slice(0, pos + 1) + replacement + content.slice(end + 1)
      const dep = ["", ".ts", ".tsx", "/index.ts"].map(ext => dest + ext).find(name =>
        [sources, blocks, "src/components/"].some(dir => fs.statSync(path.join(root, dir, name), { throwIfNoEntry: false })?.isFile()))
      if (!dep) throw new Error(`Missing ${spec} in ${file}`)
      imports.add(dep)
    }
  }
  const result = { content, imports, packages }
  cache.set(file, result)
  return result
}

fs.mkdirSync(out, { recursive: true })
function write(name, files, dependencies, registryDependencies) {
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json", name, type: "registry:block",
    dependencies: [...dependencies].sort(),
    registryDependencies: [...registryDependencies].sort().map(dep => base + dep + ".json"),
    files: [...files].map(([file, content]) => ({ type: "registry:file", path: file, target: prefix + file, content })),
  }
  fs.writeFileSync(path.join(out, name + ".json"), JSON.stringify(item, null, 2) + "\n")
}

write("styles", new Map([["keyframery.css", read(sources + "keyframery.css")]]), [], [])
for (const suffix of ["", "-motion"]) {
  for (const slug of [...components, ...templates]) {
    const files = new Map()
    const dependencies = new Set()
    const items = new Set(["styles"])
    function add(target) {
      if (files.has(target)) return
      const part = moduleSource(target, Boolean(suffix))
      files.set(target, part.content)
      for (const pkg of part.packages) dependencies.add(pkg)
      for (const dep of part.imports) {
        const sibling = dep.replace(/\.tsx$/, "")
        if (components.includes(sibling)) items.add(sibling + suffix)
        else add(dep)
      }
    }
    add(templates.includes(slug) ? slug + "/" + slug + ".tsx" : slug + ".tsx")
    write(slug + suffix, files, dependencies, items)
  }
  write("all" + suffix, [], [], components.map(slug => slug + suffix))
}
console.log(`Solid registry: ${components.length} components and ${templates.length} templates, CSS and Motion.`)
