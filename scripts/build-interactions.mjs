// Build docs sources, standalone downloads and shadcn items from the same views.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { interactions } from "../site/lib/interactions.ts"
import { sceneRenderer } from "./frameworks/scene-web.mjs"
import { interactionView } from "./frameworks/interaction-views.mjs"

const root = path.resolve(import.meta.dirname, "..")
const src = path.join(root, "src/interactions")
const read = file => fs.readFileSync(file, "utf8")
const publicFile = url => path.join(root, "public", url)
const appCSS = read(path.join(root, "src/index.css"))
const tokens = [...appCSS.matchAll(/^(?::root|\.dark|@theme|\[data-motion="\w+"\]) \{[^{}]*\}/gm)]
  .map(([block]) => block.replace(/^@theme /, ":root ")).join("\n\n")
const extensions = { react: "tsx", vue: "vue", svelte: "svelte", solid: "tsx", web: "ts" }
const types = {
  jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", png: "image/png",
  avif: "image/avif", svg: "image/svg+xml", woff2: "font/woff2", txt: "text/plain",
}

const cssEngine = read(path.join(src, "engine.ts"))
const motionType = cssEngine.slice(cssEngine.indexOf("export type MotionDriver"), cssEngine.indexOf("export const motion")).trim()
const motionEngine = read(path.join(src, "motion.ts"))
  .replace('"../components/core/motion/tokens"', '"./tokens"')
  .replace('import type { MotionDriver } from "./engine"', "\n" + motionType)
  // Both variants expose the same optional driver to the shared core.ts.
  .replace("export const motion: MotionDriver =", "export const motion: MotionDriver | undefined =")
const motionFiles = ["tokens.ts", "spring.ts"].map(name => ({
  name, content: read(path.join(root, "src/components/core/motion", name)),
}))
const motionVersion = JSON.parse(read(path.join(root, "node_modules/motion/package.json"))).version

function dependencies(framework) {
  const pkg = framework === "react" ? root : path.join(root, "frameworks/test", framework)
  const versions = JSON.parse(read(path.join(pkg, "package.json"))).dependencies
  const packages = ["@ui-sdk/core", "@ui-sdk/" + framework]
  if (framework === "solid") packages.push("solid-js", "@solidjs/web")
  return packages.map(name => name + "@" + versions[name])
}

function sourceFiles(dir, framework) {
  const entry = path.join(dir, "index.tsx")
  const component = read(entry).match(/export default function (\w+)/)?.[1]
  if (!component) throw new Error("Missing named view in " + dir)
  const core = read(path.join(dir, "core.ts"))
  const local = core.replace(/from ["']\.\.\/(?:\.\.\/interactions\/)?engine["']/, 'from "./engine"')
  if (local === core) throw new Error("Missing engine import in " + dir)
  const helpers = fs.readdirSync(dir).filter(name => name.endsWith(".ts") && name !== "core.ts")
  return [
    { name: component + "." + extensions[framework], content: interactionView(entry, framework) },
    ...(framework === "web" ? [{ name: "view.ts", content: sceneRenderer }] : []),
    { name: "core.ts", content: local },
    ...helpers.map(name => ({ name, content: read(path.join(dir, name)) })),
    { name: "style.css", content: '@import "./tokens.css";\n\n' + read(path.join(dir, "style.css")) },
    { name: "tokens.css", content: tokens + "\n" },
  ]
}

// shadcn writes source files as text. Embed the binary resources where the
// component references them so installs work under any public base path.
function installer(scene, framework, name, bundle, credits) {
  const explicitTargets = framework === "solid" || framework === "web"
  const host = { vue: "shadcn-vue.com", svelte: "shadcn-svelte.com" }[framework] ?? "ui.shadcn.com"
  const resources = bundle.assets.map(url => {
    const mime = types[path.extname(url).slice(1)]
    if (!mime) throw new Error("Unknown asset type for " + url)
    return [url, "data:" + mime + ";base64," + fs.readFileSync(publicFile(url)).toString("base64")]
  })
  return {
    $schema: "https://" + host + "/schema/registry-item.json",
    name, title: scene.title + (name.endsWith("-motion") ? " (Motion)" : ""),
    type: explicitTargets ? "registry:block" : "registry:component",
    description: scene.caption,
    dependencies: bundle.dependencies,
    registryDependencies: [],
    files: bundle.files.map(file => {
      const target = "keyframery/" + scene.slug + "/" + file.name
      let content = file.content
      for (const [url, data] of resources) content = content.replaceAll(url, data)
      // shadcn removes file-header comments while rewriting React imports.
      if (credits && file.name === "core.ts") content += "\n/*\n" + credits.trimEnd() + "\n*/\n"
      if (explicitTargets) return { type: "registry:file", path: scene.slug + "/" + file.name, target: "src/components/" + target, content }
      return {
        type: "registry:component", path: "registry/components/" + target,
        ...(framework === "svelte" ? { target } : {}), content,
      }
    }),
  }
}

function archive(file, scene, framework, bundle, credits) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "keyframery-"))
  try {
    const dest = path.join(temp, scene.slug)
    fs.mkdirSync(dest)
    for (const { name, content } of bundle.files) fs.writeFileSync(path.join(dest, name), content)
    for (const url of bundle.assets) {
      const target = path.join(dest, "public", url)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(publicFile(url), target)
    }
    const notes = [
      "# " + scene.title, "",
      framework === "web" ? "Use a TypeScript bundler with CSS imports, such as Vite." : "Use this component inside a TypeScript " + framework + " app.",
      "Install its dependencies with `npm install " + bundle.dependencies.join(" ") + "`.",
      framework === "web"
        ? `Import \`./${bundle.files[0].name}\` once in your app entry, then use \`<kf-${scene.slug}></kf-${scene.slug}>\` in HTML.`
        : "Keep the source files together and import the default component from `./" + bundle.files[0].name + "`.",
      ...(bundle.assets.length ? ["Copy the included public/demo files to your app’s public directory, preserving the /demo URL prefix."] : []),
      "Set data-motion on a parent to subtle, calm, springy, snappy or playful. Use the dark class for a dark theme.",
      "The included tokens.css supplies the default Keyframery theme. Omit that import if your project already defines these tokens.",
      "", credits,
    ]
    fs.writeFileSync(path.join(dest, "README.md"), notes.join("\n"))
    execFileSync("tar", ["-czf", file, "-C", temp, scene.slug], { env: { ...process.env, COPYFILE_DISABLE: "1" } })
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

export function buildInteractions(registry, scenes = interactions, collection = "interactions") {
  const blocks = collection === "blocks"
  const output = path.join(registry, collection)
  fs.mkdirSync(path.join(output, "styles"), { recursive: true })
  if (blocks) fs.writeFileSync(path.join(output, "styles/tokens.css"), tokens)
  for (const framework of Object.keys(extensions)) {
    const deps = dependencies(framework)
    const catalog = framework === "react" ? registry : path.join(registry, framework)
    fs.mkdirSync(catalog, { recursive: true })
    const dir = path.join(output, framework)
    const install = path.join(output, "install", framework)
    fs.mkdirSync(dir, { recursive: true })
    if (!blocks) fs.mkdirSync(install, { recursive: true })
    for (const scene of scenes) {
      const { slug } = scene
      const folder = path.join(root, "src", collection, slug)
      const files = sourceFiles(folder, framework)
      if (framework === "react") fs.copyFileSync(path.join(folder, "style.css"), path.join(output, "styles", slug + ".css"))
      const assets = [...new Set(files.flatMap(({ content }) => content.match(/\/demo\/[\w/-]+\.\w+/g) ?? []))]
      const notices = assets.filter(url => url.endsWith("-license.txt"))
      if (assets.some(url => url.startsWith("/demo/atlas/"))) notices.push("/demo/atlas/CREDITS.md")
      const credits = notices.map(url => read(publicFile(url))).join("\n\n")
      for (const motion of [false, true]) {
        const name = slug + (motion ? "-motion" : "")
        const engine = { name: "engine.ts", content: motion ? motionEngine : cssEngine }
        const bundle = {
          dependencies: motion ? [...deps, "motion@" + motionVersion] : deps,
          files: motion ? [...files, engine, ...motionFiles] : [...files, engine],
          assets,
        }
        fs.writeFileSync(path.join(dir, name + ".json"), JSON.stringify(bundle))
        const item = installer(scene, framework, blocks ? "block-" + name : name, bundle, credits)
        if (blocks) item.type = "registry:block"
        else fs.writeFileSync(path.join(install, name + ".json"), JSON.stringify(item))
        // The existing Keyframery CLI resolves names in each framework's catalog.
        // Its Solid installer checks the project's Solid runtime itself and
        // expects the same shared stylesheet as other installed components.
        const named = framework === "solid" ? {
          ...item,
          dependencies: item.dependencies.filter(dep => !/^(solid-js|@solidjs\/web)@/.test(dep)),
          registryDependencies: ["https://keyframery.com/r/solid/styles.json"],
        } : item
        const dest = path.join(catalog, item.name + ".json")
        if (fs.existsSync(dest) && !JSON.parse(read(dest)).files?.some(file => file.path === item.files[0].path)) {
          throw new Error("Interaction conflicts with an existing registry item at " + dest)
        }
        fs.writeFileSync(dest, JSON.stringify(named))
        archive(path.join(dir, name + ".tar.gz"), scene, framework, bundle, credits)
      }
    }
    console.log(`Packaged ${scenes.length} ${framework} ${collection} for CSS and Motion`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildInteractions(path.resolve(root, process.argv[2] ?? "public/r"))
}
