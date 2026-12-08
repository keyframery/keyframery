/* The Motion engine must trace the same curves as the CSS engine. */
import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8")
const compile = (path, dependencies = {}) => {
  const { outputText } = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } })
  const exports = {}
  new Function("exports", "require", outputText)(exports, (name) => dependencies[name])
  return exports
}

const spring = compile("../../src/components/core/motion/spring.ts")
const tokens = compile("../../src/components/core/motion/tokens.ts", { "./spring": spring })
const css = read("../../src/index.css")

const block = (selector) => {
  const start = css.indexOf(`${selector} {`, css.indexOf("/* Motion styles."))
  assert.ok(start > 0, `${selector} block`)
  return css.slice(start, css.indexOf("}", start))
}
const cssVar = (text, name) => new RegExp(`${name}:\\s*([^;]+);`).exec(text)?.[1].trim()
const points = (linear) => linear.slice(7, -1).split(", ").slice(1, -1).map((p) => { const [y, x] = p.split(" "); return [parseFloat(x) / 100, Number(y)] })

for (const style of ["springy", "calm", "snappy", "playful"]) {
  test(`${style}: the spring numbers trace the CSS linear() curves`, () => {
    const text = block(`[data-motion="${style}"]`)
    for (const kind of ["spring", "pop"]) {
      const shape = spring.STYLE_SPRINGS[style][kind]
      assert.equal(Number(cssVar(text, `--kf-${kind}-zeta`)), shape.zeta)
      assert.equal(Number(cssVar(text, `--kf-${kind}-omega`)), shape.omega)
      for (const [t, y] of points(cssVar(text, `--ease-${kind}`))) assert.ok(Math.abs(spring.springAt(shape, t) - y) < 0.005, `${kind} at ${t}`)
    }
  })
}

test("subtle and :root use the house tween", () => {
  for (const selector of [":root", '[data-motion="subtle"]']) {
    assert.equal(cssVar(block(selector), "--kf-spring-omega"), "0")
    assert.equal(cssVar(block(selector), "--kf-pop-omega"), "0")
  }
})

test("a Motion spring over D ms reaches the CSS curve's values at the same moments", () => {
  const shape = spring.STYLE_SPRINGS.playful.pop
  const { stiffness, damping, mass } = spring.motionTransition(shape, 420)
  const omega = Math.sqrt(stiffness / mass)
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  for (const t of [0.1, 0.25, 0.5, 0.9]) {
    const physical = spring.springAt({ zeta, omega }, t * 0.42)
    assert.ok(Math.abs(physical - spring.springAt(shape, t)) < 1e-9)
  }
})

test("transition() scales by speed, and by flourish only when asked", () => {
  const t = { speed: 0.5, flourish: 0, spring: spring.TWEEN, pop: spring.TWEEN, reduced: false }
  assert.equal(tokens.transition(t, "spring", 400).duration, 0.2)
  assert.equal(tokens.transition(t, "spring", 400, { flourish: true }).duration, 0)
  const s = { ...t, speed: 1, flourish: 1, spring: spring.STYLE_SPRINGS.springy.spring }
  assert.equal(tokens.transition(s, "spring", 400).type, "spring")
  assert.equal(tokens.transition(s, "house", 400).type, "tween")
})
