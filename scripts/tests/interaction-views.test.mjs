import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"
import test from "node:test"
import ts from "typescript"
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

for (const slug of readdirSync(scenes)) {
  const file = join(scenes, slug, "index.tsx")
  if (!existsSync(file)) continue
  test(`${slug} keeps its SDK view, state and keyed lists in every framework`, () => {
    const source = readFileSync(file, "utf8")
    assert.equal(interactionView(file, "react"), source)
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
