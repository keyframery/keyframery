// Build self-registering browser modules from the shipped UI SDK views. Vite
// shares chunks across entries, including the editor's lazy imports. Each CLI
// item carries exactly the transitive module graph needed for an offline install.
import fs from "node:fs"
import path from "node:path"
import { build } from "vite"
import { templates } from "../../site/lib/templates.ts"
import { readProps } from "../lib/props.mjs"
import { hostedAssets, webExample, webTag } from "./web-examples.mjs"

const root = path.resolve(import.meta.dirname, "../..")
const out = path.resolve(root, process.argv[2] ?? "public/r/web")
const read = name => fs.readFileSync(path.join(root, name), "utf8")
const components = JSON.parse(read("site/lib/catalog.generated.json")).entries.map(e => e.slug)
const api = readProps(root, components)
const modules = new Map()
const registers = 'import { register } from "/frameworks/web/element.js"\n'
const style = "/src/keyframery-web.css"
const entries = {}

const webDir = path.join(out, "runtime")
fs.mkdirSync(webDir, { recursive: true })

for (const slug of components) {
  const parts = api[slug].parts
  const examples = [`"demo": () => import("/src/demos/${slug}.tsx")`]
  const dir = fs.existsSync(path.join(root, "src/examples", slug, "usage.tsx")) ? "src/examples" : "frameworks/bench/examples/react"
  const folder = path.join(root, dir, slug)
  const files = fs.readdirSync(folder).filter(f => f.endsWith(".tsx"))
  for (const file of files) {
    const source = `${dir}/${slug}/${file}`
    if (webExample(slug, file, read(source)).dynamic) {
      examples.push(`"${file.slice(0, -4)}": () => import("/${source}")`)
    }
  }
  const id = "/web/" + slug + ".js"
  const lines = [registers, `import * as views from "/src/components/ui/${slug}.tsx"`]
  for (const { name, props } of parts) {
    const main = webTag(name) === "kf-" + slug
    const schema = {
      boolean: props.filter(p => p.type === "boolean").map(p => p.name),
      number: props.filter(p => /^number(?:$| \| number\[\]$)/.test(p.type)).map(p => p.name),
      events: props.filter(p => /^on[A-Z].*(?:Change|Commit)$/.test(p.name)).map(p => p.name),
    }
    lines.push(`register("${webTag(name)}", views.${name}, ${JSON.stringify(schema)}${main ? ", {" + examples.join(",") + "}" : ""})`)
  }
  if (!parts.some(p => webTag(p.name) === "kf-" + slug)) throw new Error("Missing Web Component root for " + slug)
  modules.set(id, lines.join("\n"))
  entries[slug] = id
}
for (const { slug, name } of templates) {
  const id = "/web/" + slug + ".js"
  const schema = { boolean: [], number: [], events: [], defaults: slug === "round" ? {} : { askEndpoint: null } }
  modules.set(id, `${registers}
    import { ${slug === "round" ? "RoundLanding" : name} as View } from "/src/templates/${slug}/${slug}.tsx"
    register("kf-${slug}", View, ${JSON.stringify(schema)})`)
  entries[slug] = id
}

// Compile only library classes. Scope the reset to the rendered elements so a
// plain HTML page keeps its own body styles, links, headings and form controls.
const css = read("src/index.css").split("@layer base {")[0]
  .replace('@import "tailwindcss";', '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities) source(none);')
  .replace('@import "@fontsource-variable/inter";', '@source "./components";\n@source "./examples";\n@source "./templates";\n@source "./demos";')
modules.set(style, `@layer theme, base, components, utilities;
${css}
@layer base {
  :where([data-kf-element]) {
    display: contents;
    font-family: var(--font-sans);
    color: var(--foreground);
    line-height: 1.5;
    & :where(*, ::before, ::after) { box-sizing: border-box; border: 0 solid; margin: 0; padding: 0; }
    & :where(button, input, textarea, select) { font: inherit; color: inherit; background: transparent; border-radius: 0; }
    & :where(img, svg, canvas, video) { display: block; vertical-align: middle; }
    & :where(h1,h2,h3,h4,h5,h6) { font-size: inherit; font-weight: inherit; }
    & :where(ul,ol) { list-style: none; }
    & :where(a) { color: inherit; text-decoration: inherit; }
    & :where(dialog,[popover]) { color: inherit; background: transparent; }
    & :where([hidden]:not([hidden="until-found"])) { display: none !important; }
  }
}`)
modules.set("/web/styles.js", `import "${style}"`)
entries.styles = "/web/styles.js"

function write(name, files, dependencies) {
  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json", name, type: "registry:block",
    dependencies: [],
    registryDependencies: dependencies.map(dep => "https://keyframery.com/r/web/" + dep + ".json"),
    files: [...files].map(([file, content]) => ({
      path: file, target: "src/components/keyframery/" + file, type: "registry:file", content,
    })),
  }
  fs.writeFileSync(path.join(out, name + ".json"), JSON.stringify(item))
}

for (const suffix of ["", "-motion"]) {
  const result = await build({
    root, publicDir: false, configFile: false, logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    resolve: { alias: { "@": path.join(root, "src") } },
    plugins: [{
      name: "keyframery-web",
      enforce: "pre",
      resolveId(id) {
        if (id === style) return path.join(root, id)
        if (modules.has(id)) return id
        if (suffix && id.includes("/components/primitives/")) {
          const motion = id.replace("/components/primitives/", "/components/motion/primitives/").replace(/(\.tsx)?$/, ".tsx")
          if (fs.existsSync(motion)) return motion
        }
      },
      load(id) { return modules.get(id === path.join(root, style) ? style : id) },
      transform(code, id) {
        if (id.includes("/src/templates/") || id.includes("/examples/") || id.includes("/src/demos/")) {
          return hostedAssets(code)
        }
      },
    }],
    build: {
      write: false, minify: "esbuild", cssMinify: true, target: "es2022",
      cssCodeSplit: false, modulePreload: false,
      rollupOptions: { input: entries, output: {
        entryFileNames: "[name].js", chunkFileNames: "chunks/[hash].js", assetFileNames: "keyframery[extname]",
      } },
    },
  })
  const { output } = Array.isArray(result) ? result[0] : result
  const chunks = new Map(output.filter(c => c.type === "chunk").map(c => [c.fileName, c]))
  const sheet = output.find(c => c.fileName === "keyframery.css").source
  if (!suffix) {
    write("styles", [["keyframery.css", sheet]], [])
    fs.writeFileSync(path.join(webDir, "keyframery.css"), sheet)
  }
  const runtime = path.join(webDir, suffix ? "motion" : "css")
  fs.rmSync(runtime, { recursive: true, force: true })
  fs.mkdirSync(path.join(runtime, "chunks"), { recursive: true })
  for (const [file, chunk] of chunks) fs.writeFileSync(path.join(runtime, file), chunk.code)
  // Browser code shared by every component is downloaded once, even for "all".
  const shared = new Map()
  function collect(entry) {
    const files = new Map()
    function add(file) {
      if (files.has(file) || shared.has(file)) return
      const chunk = chunks.get(file)
      if (!chunk) throw new Error(`Unbundled import ${file} in ${entry}`)
      files.set(file, chunk.code)
      for (const dep of [...chunk.imports, ...chunk.dynamicImports]) add(dep)
    }
    add(entry)
    return files
  }
  const renderer = [...chunks.values()].find(chunk => Object.keys(chunk.modules).includes(path.join(root, "frameworks/web/element.js")))
  if (!renderer) throw new Error("Web Components renderer missing from build")
  for (const [file, code] of collect(renderer.fileName)) shared.set(file, code)
  write("runtime" + suffix, shared, ["styles"])
  for (const slug of [...components, ...templates.map(t => t.slug)]) {
    write(slug + suffix, collect(slug + ".js"), ["runtime" + suffix])
  }
  write("all" + suffix, [], components.map(slug => slug + suffix))
  console.log(`Web Components (${suffix ? "Motion" : "CSS"}): ${components.length} components, ${templates.length} templates, ${chunks.size} modules.`)
}
