import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

// Locale rules that keep stored data stable while the reader's language changes.
const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)
const modules = new Map()
function load(name) {
  const file = [".ts", ".tsx", "/index.ts"].map((ext) => path.join(root, name + ext)).find((candidate) => fs.existsSync(candidate))
  if (modules.has(file)) return modules.get(file).exports
  const module = { exports: {} }
  modules.set(file, module)
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  })
  const base = path.dirname(path.relative(root, file))
  new Function("require", "module", "exports", outputText)((id) => {
    if (id.startsWith("./")) return load(path.join(base, id.slice(2)))
    return require(id)
  }, module, module.exports)
  return module.exports
}

test("deal lines generated from a plan show in the reader's language; typed lines stay as written", () => {
  const { dealLineName, crmStrings } = load("crm-strings")
  const [es, ar] = crmStrings["{plan} annual plan"]
  const spanish = () => es
  const arabic = () => ar
  assert.equal(dealLineName({ name: "Growth annual plan", planId: "plan-growth" }, "Growth", spanish), "Plan anual Growth")
  assert.equal(dealLineName({ name: "Plan anual Growth", planId: "plan-growth" }, "Growth", arabic), ar.replace("{plan}", "Growth"))
  assert.equal(dealLineName({ name: "Onsite training", planId: "plan-growth" }, "Growth", spanish), "Onsite training")
  assert.equal(dealLineName({ name: "Growth annual plan" }, "Growth", spanish), "Growth annual plan")
})

test("checkout reads Arabic-Indic digits as numbers", () => {
  const { asciiDigits } = load("crm-values")
  assert.equal(asciiDigits("٠٨/٢٩"), "08/29")
  assert.equal(asciiDigits("٤٢٤٢ ٤٢٤٢"), "4242 4242")
})
