import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import ts from "typescript"

const read = (file) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8")
function load(file, modules, document) {
  const { outputText } = ts.transpileModule(read(file), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
  })
  const exports = {}
  new Function("exports", "require", "document", outputText)(exports, (name) => modules[name], document)
  return exports
}

const spring = load("src/components/core/motion/spring.ts", {})
const tokens = load("src/components/core/motion/tokens.ts", { "./spring": spring })

function fixture() {
  const animations = []
  let start
  const controls = load("src/components/core/motion/moves.ts", {
    "./tokens": { ...tokens, readMotion: (el) => ({
      reduced: el.reduced, speed: 1, flourish: 1, spring: spring.TWEEN, pop: spring.TWEEN,
    }) },
    motion: {
      animate: (_, values) => {
        animations.push(values)
        return { stop() {} }
      },
      press: (_, handler) => {
        start = handler
        return () => {}
      },
    },
  })
  return { controls, animations, press: () => start() }
}

test("Motion checks the current disabled and read-only state on every press", () => {
  const { controls, animations, press } = fixture()
  let blocked = ""
  const item = { style: {}, matches: (selector) => blocked !== "" && selector.includes(blocked) }
  const stop = controls.press(item)
  for (blocked of ["[data-disabled]", "[data-readonly]", ":disabled", "[readonly]", '[aria-disabled="true"]', '[aria-readonly="true"]']) {
    assert.equal(press(), undefined, blocked)
  }
  assert.equal(animations.length, 0)
  blocked = ""
  const release = press()
  release()
  assert.deepEqual(animations, [{ scale: 0.96 }, { scale: 1 }])
  stop()
})

test("reduced motion skips tab entry, exit and the browser exit hold", () => {
  const { controls, animations } = fixture()
  const panel = { reduced: true, dataset: { activationDirection: "left" }, animate: () => assert.fail("exit held") }
  controls.directionIn(panel)()
  controls.directionOut(panel)
  assert.equal(animations.length, 0)
  panel.reduced = false
  delete panel.animate
  controls.directionIn(panel)()
  controls.directionOut(panel)
  assert.equal(animations.length, 2)
})

test("presence starts once when UI SDK marks a part after its attachment mounts", (t) => {
  const original = globalThis.MutationObserver
  t.after(() => {
    if (original) globalThis.MutationObserver = original
    else delete globalThis.MutationObserver
  })
  let flush
  globalThis.MutationObserver = class {
    constructor(callback) { flush = callback }
    observe() {}
    disconnect() {}
  }
  const { controls } = fixture()
  const attributes = new Set()
  const setAttribute = (key) => attributes.add(key)
  const item = { setAttribute, hasAttribute: (key) => attributes.has(key) }
  const calls = []
  const moves = {
    onEnter() { calls.push("enter") },
    onLeave() { calls.push("exit") },
  }
  const stop = controls.presence(item, moves)
  assert.deepEqual(calls, [], "a default-open part stays still")
  item.setAttribute("data-starting-style", "")
  item.setAttribute("data-starting-style", "")
  flush()
  assert.deepEqual(calls, ["enter"])
  attributes.delete("data-starting-style")
  item.setAttribute("data-ending-style", "")
  assert.deepEqual(calls, ["enter", "exit"], "exit must start synchronously")
  attributes.delete("data-ending-style")
  item.setAttribute("data-starting-style", "")
  flush()
  assert.deepEqual(calls, ["enter", "exit", "enter"])
  stop()
  assert.equal(item.setAttribute, setAttribute)
  const detach = controls.presence(item, moves)
  assert.deepEqual(calls, ["enter", "exit", "enter", "enter"], "a pre-existing marker still works")
  detach()
})

test("Motion forwards React 19 ref cleanup, falling back to null for older callbacks and object refs", () => {
  const { useMove } = load("src/components/motion/use-move.ts", {
    react: { useRef: (current) => ({ current }), useCallback: (callback) => callback },
  })
  const node = {}
  const calls = []
  const cleanup = useMove((el) => {
    calls.push(el)
    return () => calls.push("ref cleanup")
  }, () => () => calls.push("move cleanup"))(node)
  cleanup()
  assert.deepEqual(calls, [node, "move cleanup", "ref cleanup"])

  const legacy = []
  useMove((el) => { legacy.push(el) })(node)()
  assert.deepEqual(legacy, [node, null])
  const ref = { current: null }
  const detach = useMove(ref)(node)
  assert.equal(ref.current, node)
  detach()
  assert.equal(ref.current, null)
})

for (const framework of ["React", "Vue"]) {
  test(`${framework} provider restores the existing motion and speed when props change and on unmount`, () => {
    const attrs = new Map([["data-motion", "snappy"]])
    const css = new Map([["--kf-speed", ["0.9", "important"]]])
    const documentElement = {
      getAttribute: (key) => attrs.get(key) ?? null,
      setAttribute: (key, value) => attrs.set(key, value),
      removeAttribute: (key) => attrs.delete(key),
      style: {
        getPropertyValue: (key) => css.get(key)?.[0] ?? "",
        getPropertyPriority: (key) => css.get(key)?.[1] ?? "",
        setProperty: (key, value, priority = "") => css.set(key, [value, priority]),
        removeProperty: (key) => css.delete(key),
      },
    }
    const props = { motion: "calm", speed: "fast" }
    let render, cleanup
    if (framework === "React") {
      const react = { createContext: () => ({}), useLayoutEffect: (effect) => { cleanup = effect() } }
      const { KeyframeryProvider } = load("src/lib/keyframery.tsx", { react }, { documentElement })
      render = () => KeyframeryProvider(props)
    } else {
      const vue = {
        defineComponent: (definition) => definition,
        onBeforeUnmount: (fn) => { cleanup = fn },
        watchEffect: (effect) => { render = () => effect((fn) => { cleanup = fn }) },
      }
      const file = "frameworks/vue/_lib/keyframery.ts"
      assert.equal(read(file), read("scripts/frameworks/vue-parts/_lib/keyframery.ts"))
      const { KeyframeryProvider } = load(file, { vue }, { documentElement })
      KeyframeryProvider.setup(props, { slots: {} })
    }
    render()
    assert.equal(attrs.get("data-motion"), "calm")
    assert.deepEqual(css.get("--kf-speed"), ["0.6", ""])
    props.motion = undefined
    props.speed = 0
    cleanup()
    render()
    assert.equal(attrs.get("data-motion"), "snappy")
    assert.deepEqual(css.get("--kf-speed"), ["0", ""])
    cleanup()
    assert.deepEqual(css.get("--kf-speed"), ["0.9", "important"])

    attrs.clear()
    css.clear()
    props.motion = "playful"
    render()
    cleanup()
    assert.equal(attrs.size, 0)
    assert.equal(css.size, 0)
  })
}

test("Generated press moves preserve each control's CSS scale", () => {
  for (const [name, depth] of [["checkbox", 0.14], ["radio", 0.14], ["pagination", 0.08], ["toggle", 0.06]]) {
    const css = read(`src/components/primitives/${name}.tsx`)
    const motion = read(`src/components/motion/primitives/${name}.tsx`)
    assert.ok(css.includes(`active:scale-[calc(1-${depth}*var(--kf-flourish,1))]`), name)
    assert.ok(motion.includes(`kf.press(el, { scale: ${depth} })`), name)
  }
})
