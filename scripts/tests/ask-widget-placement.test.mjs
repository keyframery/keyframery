import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import ts from "typescript"

const source = readFileSync(new URL("../../src/templates/frontdesk/ask-placement.ts", import.meta.url), "utf8")
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } })
const { placeAsk } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`)

const size = { width: 366, height: 450, minWidth: 294, minHeight: 315 }
const desktop = { left: 0, top: 0, width: 1440, height: 900 }
const phone = { left: 0, top: 0, width: 390, height: 844 }
const right = (rect) => rect.left + rect.width
const bottom = (rect) => rect.top + rect.height
const overlaps = (a, b) => a.left < right(b) && b.left < right(a) && a.top < bottom(b) && b.top < bottom(a)

test("anchors on the inline end in both directions", () => {
  const ltr = placeAsk(desktop, null, false, size)
  const rtl = placeAsk(desktop, null, true, size)
  assert.equal(right(ltr), 1428)
  assert.equal(rtl.left, 12)
  assert.equal(bottom(ltr), bottom(rtl))
})

test("shrinks or moves clear of a control on desktop and phone", () => {
  const desktopTarget = { left: 1300, top: 620, width: 60, height: 32 }
  const moved = placeAsk(desktop, desktopTarget, false, size)
  assert.ok(moved)
  assert.ok(!overlaps(moved, desktopTarget))
  const phoneTarget = { left: 16, top: 465, width: 358, height: 44 }
  const shrunk = placeAsk(phone, phoneTarget, false, size)
  assert.ok(shrunk)
  assert.ok(shrunk.height < size.height)
  assert.ok(!overlaps(shrunk, phoneTarget))
})

test("leaves space for a smaller surface when the chat cannot fit", () => {
  const target = { left: 0, top: 220, width: 390, height: 410 }
  assert.equal(placeAsk(phone, target, false, size), undefined)
  const launcher = placeAsk(phone, target, false, { width: 76, height: 44, minWidth: 76, minHeight: 44 })
  assert.ok(launcher)
  assert.ok(!overlaps(launcher, target))
})
