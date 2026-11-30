import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import { setTimeout as delay } from "node:timers/promises"
import ts from "typescript"

const core = path.resolve(import.meta.dirname, "../../src/components/core")
const require = createRequire(import.meta.url)

function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(core, file + ".ts"), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const module = { exports: {} }
  new Function("require", "module", "exports", outputText)(
    (id) => id.startsWith("@/components/core/") ? load(path.basename(id)) : require(id), module, module.exports,
  )
  return module.exports
}

const { makeAgentPointer } = load("agent-pointer")
const { plannedRef } = load("agent-pointer-target")
const { createApprovals } = load("approval")

test("plan refs resolve by key, whole label or row text", () => {
  const components = [
    { ref: "c1", component: "select", label: "Viewing time", actions: ["setValue"] },
    { ref: "c2", component: "button", label: "Approve", row: "Maya Okafor", actions: ["press"] },
    { ref: "c3", component: "button", label: "Approve", row: "Renée Smith", actions: ["press"] },
  ]
  assert.equal(plannedRef({ ref: "c1", action: "setValue" }, components), "c1")
  assert.equal(plannedRef({ ref: "Viewing time", action: "setValue" }, components), "c1")
  assert.equal(plannedRef({ ref: "Renee Smith", action: "click" }, components), "c3")
  assert.equal(plannedRef({ ref: "Approve", action: "click" }, components), undefined)
})

function setup(snapshots, act, approvalHandler) {
  const phases = []
  let observe
  let snapshotsRead = 0
  let calls = 0
  let pending = []
  const listeners = new Set()
  const approvals = {
    pending: () => pending,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async allow(step) {
      if (step.confirm === undefined) return true
      pending = [{ id: "request", step }]
      listeners.forEach((listener) => listener())
      pending = []
      return true
    },
  }
  const pointer = makeAgentPointer(() => undefined)
  const noop = () => {}
  const observer = class { observe() {} disconnect() {} }
  const doc = {
    body: {},
    querySelectorAll: () => [],
    addEventListener: noop, removeEventListener: noop,
    defaultView: {
      innerWidth: 800, innerHeight: 600, ResizeObserver: observer, MutationObserver: observer,
      addEventListener: noop, removeEventListener: noop,
      matchMedia: () => ({ matches: true, addEventListener: noop, removeEventListener: noop }),
    },
  }
  const detach = pointer.attach({
    ownerDocument: doc,
    closest: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  }, (state) => phases.push(state))
  const gate = pointer.wrapAllow({ approvals: approvalHandler ?? approvals })
  const bridge = {
    snapshot: () => { snapshotsRead++; return snapshots },
    subscribe: (listener) => { observe = listener; return noop },
    async act(input, { signal }) {
      calls += 1
      return (await act(input, (action) => gate(action, { signal }), (change) => observe({ source: "agent", ...change }))) ??
        { ok: true, steps: [], appeared: [], values: {} }
    },
  }
  return { pointer, run: (input) => pointer.run(bridge, input), phases, calls: () => calls, snapshotsRead: () => snapshotsRead, detach }
}

test("converted, unmatched and repeated gates keep plan order and give each decision one Approval", async () => {
  const steps = [
    { ref: "Viewing time", action: "setValue", args: ["Saturday, 11:00"] },
    { ref: "Viewing time", action: "setValue", args: ["Saturday, 14:00"] },
    { ref: "Manage booking", action: "click" },
    { ref: "Cancel booking", action: "setValue", args: ["Cancel booking"] },
  ]
  const select = { ref: "c1", component: "select", label: "Viewing time", action: "setValue", confirm: "Change appointment" }
  const button = { ref: "c2", component: "button", label: "Manage booking", action: "press", args: [] }
  const cancel = { ...button, ref: "c3", label: "Cancel booking", args: ["Cancel booking"], confirm: "Release slot" }
  const extra = { ...button, ref: "c4", label: "Extra", confirm: "Extra mutation" }
  const fixture = setup([
    { ...select, label: "Viewing time at the office", actions: ["setValue"] },
    { ...button, actions: ["press"] },
  ], async (input, gate, change) => {
    assert.strictEqual(input.steps, steps)
    for (const [name, value] of [["Saturday, 11:00", "sat-11"], ["Saturday, 14:00", "sat-14"]]) {
      assert.equal(await gate({ ...select, args: [name] }), true)
      change({ ref: select.ref, key: "open", value: true })
      change({ ref: select.ref, key: "open", value: false })
      assert.equal(await gate({ ...select, args: [value] }), true)
      change({ ref: select.ref, key: "value", value })
    }
    assert.equal(await gate(button), true)
    assert.equal(await gate(cancel), true)
    assert.equal(await gate(extra), true)
    assert.equal(await gate({ ref: "c5", component: "tabs", action: "setValue", args: ["other"] }), true)
    assert.equal(await gate({ ref: "c6", component: "dialog", action: "setOpen", args: [true] }), true)
  })
  try {
    assert.equal((await fixture.run({ steps })).ok, true)
    assert.equal(fixture.snapshotsRead(), 1)
    assert.deepEqual(fixture.phases.filter(({ phase }, i) => phase === "travel" && fixture.phases[i - 1]?.phase !== "travel").map(({ message }) => message), [
      "Choosing Viewing time", "Choosing Viewing time", "Pressing Manage booking", "Pressing Cancel booking", "Pressing Extra", "Opening this control",
    ])
    assert.deepEqual(fixture.phases.filter(({ request }) => request).map(({ request }) => request.step.confirm), [
      "Change appointment", "Change appointment", "Release slot", "Extra mutation",
    ])
  } finally {
    fixture.detach()
  }
})

const press = (ref) => ({ steps: [{ ref, action: "press" }] })
const rejected = { ok: false, steps: [], appeared: [], values: {}, error: { step: 0, message: "The person said no (raw bridge error)." } }

test("fast retries coalesce failures and completion without another live announcement", async () => {
  const fixture = setup([], ({ steps }) => steps[0].ref === "Save" ? rejected : undefined)
  try {
    await fixture.pointer.session(async () => {
      assert.equal((await fixture.run(press("Save"))).ok, false)
      assert.equal((await fixture.run(press("Save settings"))).ok, true)
      assert.equal(fixture.phases.at(-1).canTakeOver, true)
    })
    await delay(430)
    assert.deepEqual([...new Set(fixture.phases.map(({ announcement }) => announcement).filter(Boolean))], ["Done."])
    assert.equal(fixture.phases.some(({ phase }) => ["denied", "failed"].includes(phase)), false)
    assert.equal((await fixture.run(press("Save"))).ok, false)
    await delay(430)
    assert.equal(fixture.phases.at(-1).phase, "failed")
    assert.equal(fixture.phases.at(-1).announcement, "Couldn't press Save. Claude may try another way.")
  } finally {
    fixture.detach()
  }
})

test("Take over cancels an approval and holds every run until explicit resume", async () => {
  const approvals = createApprovals()
  const action = { ref: "c1", component: "button", label: "Delete project", action: "press", args: [], confirm: "Delete Staging" }
  const fixture = setup([], async (_input, gate) => await gate(action) ? undefined : rejected, approvals)
  try {
    const next = fixture.run(press(action.label))
    await delay(0)
    assert.equal(fixture.phases.at(-1).announcement, "Needs your OK: Delete Staging")
    fixture.pointer.takeOver()
    const stopped = await next
    assert.match(stopped.error.message, /person took over.*ask them/)
    assert.equal(approvals.pending().length, 0)
    fixture.pointer.reset()
    assert.deepEqual((await fixture.run(press(action.label))).error, stopped.error)
    assert.equal(fixture.calls(), 1)
    assert.equal(fixture.phases.at(-1).phase, "taken-over")

    fixture.pointer.resume()
    const retried = fixture.run(press(action.label))
    await delay(0)
    approvals.pending()[0].deny()
    assert.equal((await retried).ok, false)
    assert.equal(fixture.phases.at(-1).phase, "denied")
    assert.equal(fixture.phases.at(-1).message, "You said no. Earlier changes are kept.")
    fixture.pointer.takeOver()
    assert.equal(fixture.phases.at(-1).held, true)
  } finally {
    fixture.detach()
  }
})

test("approval for a no-op selection does not carry over to the next selection", async () => {
  const select = { ref: "c1", component: "select", label: "Viewing time", action: "setValue", confirm: "Change appointment" }
  const fixture = setup([{ ...select, value: "sat-11", actions: ["setValue"] }], async (_input, gate, change) => {
    assert.equal(await gate({ ...select, args: ["sat-11"] }), true)
    change({ ref: select.ref, key: "open", value: true })
    change({ ref: select.ref, key: "open", value: false })
    assert.equal(await gate({ ...select, args: ["sat-14"] }), true)
    change({ ref: select.ref, key: "value", value: "sat-14" })
  })
  try {
    assert.equal((await fixture.run({ steps: ["sat-11", "Saturday, 14:00"].map((value) => ({
      ref: select.label, action: "setValue", args: [value],
    })) })).ok, true)
    assert.equal(fixture.phases.filter(({ request }) => request).length, 2)
  } finally {
    fixture.detach()
  }
})
