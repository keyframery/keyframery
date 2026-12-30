import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"
import test from "node:test"
import ts from "typescript"
import { interactionExample } from "../../site/lib/interaction-code.ts"
import { interactionView } from "../frameworks/interaction-views.mjs"

const root = resolve(import.meta.dirname, "../..")
const scenes = join(root, "src/interactions")
const loops = { vue: /v-for=.* :key=/g, svelte: /\{#each .* \(.+\)\}/g, solid: /<For each=.* keyed=/g }
const slots = { vue: /<Root v-slot="\{ state: \w+ \}"/, svelte: /\{#snippet children\(\w+\)\}/, solid: /<Root[^>]*>\s*\{\(\w+\) =>/ }

// The three framework test apps install their compilers separately. Always
// exercise generation, and compile with native tools where installed.
function compile(framework, code, slug) {
  const app = join(root, "frameworks/test", framework)
  if (!existsSync(join(app, "node_modules"))) return
  const require = createRequire(join(app, "package.json"))
  if (framework === "vue") {
    const { parse, compileScript } = require("vue/compiler-sfc")
    const { descriptor, errors } = parse(code, { filename: slug + ".vue" })
    assert.deepEqual(errors, [])
    compileScript(descriptor, { id: slug, inlineTemplate: true })
  } else if (framework === "svelte") {
    require("svelte/compiler").compile(code, { filename: slug + ".svelte" })
  } else {
    require("@babel/core").transformSync(code, {
      configFile: false, babelrc: false, parserOpts: { plugins: ["typescript", "jsx"] },
      plugins: [require("@solidjs/babel-plugin")],
    })
  }
}

test("configured interaction wrappers keep pasted text literal in every framework", () => {
  const controls = {
    title: { type: "text", label: "Link title", default: "Keyframery", attr: "data-kf-orbit-title" },
    hover: { type: "switch", label: "Open on hover", default: true, attr: "data-kf-orbit-hover" },
    radius: { type: "slider", label: "Corners", min: 0, max: 32, default: 32, css: "--kf-orbit-radius", suffix: "px" },
    tint: { type: "color", label: "Colour", default: "", css: "--kf-orbit-color" },
  }
  const values = { title: 'A "quote" & {literal} </div><script>', hover: false, radius: 0, tint: "#12abc0" }
  for (const name of ["React", "Solid", "Vue", "Svelte", "Web Components"]) {
    const plain = interactionExample("orbit-copy", name, 1, controls, { hover: true, radius: 32 })
    assert.equal(plain.code, interactionExample("orbit-copy", name).code)
    const { code, style, attributes } = interactionExample("orbit-copy", name, 1 / 1.5, controls, values)
    assert.deepEqual(attributes, { "data-kf-orbit-hover": "false", "data-kf-orbit-title": values.title })
    assert.deepEqual(style, { "--kf-orbit-radius": "0px", "--kf-orbit-color": "#12abc0", "--kf-speed": "0.6667" })
    assert.match(code, /data-kf-orbit-hover="false"/)
    assert.doesNotMatch(code, /\{literal\}|<\/div><script>/)
    for (const [key, value] of Object.entries(style)) assert.ok(code.includes(key) && code.includes(value))
    if (name === "React" || name === "Solid") {
      const view = ts.createSourceFile("example.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      assert.equal(view.parseDiagnostics.length, 0)
    }
    if (name === "Web Components") {
      assert.match(code, /<kf-orbit-copy><\/kf-orbit-copy>/)
      assert.match(code, /OrbitCopy\.ts"/)
    } else if (name !== "React") compile(name.toLowerCase(), code, "example")
  }
})

for (const slug of readdirSync(scenes)) {
  const file = join(scenes, slug, "index.tsx")
  if (!existsSync(file)) continue
  test(`${slug} keeps its SDK view, state and keyed lists in every framework`, () => {
    const source = readFileSync(file, "utf8")
    assert.equal(interactionView(file, "react"), source)
    const web = interactionView(file, "web")
    assert.equal(ts.createSourceFile("view.ts", web, ts.ScriptTarget.Latest, true).parseDiagnostics.length, 0)
    assert.ok(web.includes(`const tag = "kf-${slug}"`))
    assert.equal(web.match(/key: "\d+:"/g)?.length ?? 0, source.match(/\.map\(/g)?.length ?? 0)
    assert.doesNotMatch(web, /use client|@ui-sdk\/react|className=|innerHTML/)
    assert.match(web, /from ["']\.\/core["']/)
    assert.match(web, /import ["']\.\/style\.css["']/)
    for (const [framework, pattern] of Object.entries(loops)) {
      const code = interactionView(file, framework)
      assert.ok(code.includes(`@ui-sdk/${framework}/primitive`))
      assert.match(code, /from ["']\.\/core["']/)
      assert.match(code, /import ["']\.\/style\.css["']/)
      assert.match(code, slots[framework])
      assert.doesNotMatch(code, /use client|@ui-sdk\/react|className=|&amp;nbsp;/)
      assert.equal(code.match(pattern)?.length ?? 0, source.match(/\.map\(/g)?.length ?? 0, framework)
      if (framework === "solid") {
        const view = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
        assert.equal(view.parseDiagnostics.length, 0)
      }
      compile(framework, code, slug)
    }
  })
}
