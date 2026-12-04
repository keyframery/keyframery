import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../../src/templates/backroom")
const require = createRequire(import.meta.url)

function load(name) {
  const file = [".ts", ".tsx"].map(ext => path.join(root, name + ext)).find(file => fs.existsSync(file))
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  const module = { exports: {} }
  new Function("require", "module", "exports", outputText)(id => {
    if (id === "@/components/ui/toast") return { createToaster: () => ({}) }
    if (id === "./agent") return {}
    return id.startsWith("./") ? load(id.slice(2)) : require(id)
  }, module, module.exports)
  return module.exports
}

const { initialState, reducer } = load("store")

test("restore reverses an inventory receipt as one operation and keeps the current shell and account session", () => {
  const start = initialState()
  const incoming = start.incoming[0]
  let state = reducer(start, { type: "inventory/adjust", incomingId: incoming.id, adjustment: {
    id: "receipt", variantId: incoming.variantId, from: 0, to: 12, reason: "received", by: "Staff", at: "2026-12-04T00:00:00Z",
  } })
  assert.equal(state.incoming.some(shipment => shipment.id === incoming.id), false)
  assert.equal(state.adjustments.length, 1)
  assert.equal(state.products.flatMap(product => product.variants).find(variant => variant.id === incoming.variantId).stock, 12)
  state = reducer(state, { type: "appearance/set", patch: { theme: "dark" } })
  state = reducer(state, { type: "workspace/switch", id: "sandbox" })
  state = reducer(state, { type: "session/signOut" })
  const restored = reducer(state, { type: "store/restore", state: start })
  assert.deepEqual(restored, { ...start, appearance: state.appearance, session: null, workspace: "sandbox" })
})

test("restore reverses tracking, status, the timeline and a demo password change", () => {
  const start = initialState()
  const fulfilled = reducer(start, { type: "order/fulfil", number: 1460, carrier: "DHL", tracking: "DEMO1460", by: "Staff" })
  const order = fulfilled.orders.find(order => order.number === 1460)
  assert.equal(order.tracking.number, "DEMO1460")
  assert.equal(order.events.at(-1).text, "Fulfilled 1 item. DHL DEMO1460.")
  const seededTimeline = start.orders.flatMap(({ events }) => events).filter(({ kind }) => kind === "fulfilled")
  assert.ok(seededTimeline.some(({ text }) => text.startsWith("Fulfilled 1 item.")))
  assert.ok(seededTimeline.some(({ text }) => /^Fulfilled [2-9] items\./.test(text)))
  assert.ok(seededTimeline.every(({ text }) => !text.startsWith("Fulfilled 1 items.")))
  const changed = reducer(fulfilled, { type: "account/password", email: "sample@example.test", password: "demo-test-only" })
  assert.notDeepEqual(changed.passwords, start.passwords)
  assert.deepEqual(reducer(changed, { type: "store/restore", state: start }), start)
})
