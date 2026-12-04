import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../..")
const require = createRequire(import.meta.url)

function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const module = { exports: {} }
  new Function("require", "module", "exports", outputText)(
    (id) => id.startsWith("@/") ? load("src/" + id.slice(2) + ".ts") : require(id),
    module, module.exports,
  )
  return module.exports
}

const { ASK_REFUSAL, isAskRefusal } = load("src/templates/backroom/ask-contract.ts")
const { guardAnswer, guardTextStream } = load("app/api/ask/policy.ts")
const { createMemoryLimits, DAILY_SITE_MICROUSD, DAILY_TOKENS, RESERVE_MICROUSD, usageCharge } = load("app/api/ask/limits.ts")
const { receiptSchema, readSigned, renewSession, sessionCookie, sessionOf, sign, verified } = load("app/api/ask/session.ts")
const now = Date.UTC(2026, 11, 4, 12)
const run = (id, options) => ({
  id, now, visitor: "visitor", tokens: 1000, startsTask: true, siteBudget: DAILY_SITE_MICROUSD, ...options,
})

test("refusals are recognized as the complete fixed line", () => {
  assert.equal(isAskRefusal(ASK_REFUSAL), true)
  assert.equal(isAskRefusal("  " + ASK_REFUSAL + "\n"), true)
  assert.equal(isAskRefusal(ASK_REFUSAL + " Try again."), false)
})

test("the display guard caps complete characters and replaces fenced code, HTML and JavaScript", () => {
  const print = "Pebble shore is out of stock in 50×70 cm."
  assert.equal(guardAnswer(print), print)
  assert.equal(guardAnswer("🖼️".repeat(600)).endsWith("…"), true)
  assert.equal(Array.from(guardAnswer("🖼".repeat(601))).length, 600)
  for (const code of [
    "See below\n" + String.fromCharCode(96).repeat(3) + "js\nalert(1)\n" + String.fromCharCode(96).repeat(3),
    "~~~html\n<p>Admin</p>\n~~~",
    "Try <script src='shop.js'></script>.",
    "const tracking = getShippingLabel()",
    "import { tool } from 'ai'",
    "function run() { alert(1) }",
    "Here is a preview: <img src=x />",
  ]) {
    assert.equal(guardAnswer("x".repeat(700) + "\n" + code), ASK_REFUSAL, code)
  }
})

async function transformed(parts) {
  const source = ReadableStream.from(parts)
  const output = []
  for await (const part of source.pipeThrough(guardTextStream())) output.push(part)
  return output
}

test("the text stream checks code fences split across provider deltas", async () => {
  const tick = String.fromCharCode(96)
  const output = await transformed([
    { type: "start-step" },
    { type: "text-start", id: "first" },
    { type: "text-delta", id: "first", text: "Here is " + tick },
    { type: "text-delta", id: "first", text: tick + tick + "js\nalert(1)" },
    { type: "text-end", id: "first" },
    { type: "finish-step" },
  ])
  assert.deepEqual(output.filter((part) => part.type === "text-delta").map((part) => part.text), [ASK_REFUSAL])
})

test("the text stream forwards tools and omits their preliminary text", async () => {
  const tool = { type: "tool-call", toolName: "snapshot" }
  const output = await transformed([
    { type: "start-step" },
    { type: "text-start", id: "first" },
    { type: "text-delta", id: "first", text: "I can search." },
    { type: "text-end", id: "first" },
    tool,
    { type: "finish-step" },
  ])
  assert.deepEqual(output, [{ type: "start-step" }, tool, { type: "finish-step" }])
})

test("the sliding minute counts task starts and never blocks a continuation", () => {
  const quota = createMemoryLimits()
  for (let i = 0; i < 6; i += 1) assert.equal(quota.reserve(run("run-" + i, { now: now + i })).ok, true)
  for (let i = 0; i < 9; i += 1) assert.equal(quota.reserve(run("continuation-" + i, { startsTask: false })).ok, true)
  assert.deepEqual(quota.reserve(run("excess", { now: now + 59_999 })), { ok: false, reason: "rate", retryAfter: 1 })
  assert.equal(quota.reserve(run("next", { now: now + 60_000 })).ok, true)
  assert.equal(quota.reserve(run("other", { visitor: "different" })).ok, true)
})

test("daily visitor reservations enforce the token limit and reconcile measured tokens", () => {
  const quota = createMemoryLimits()
  const first = quota.reserve(run("first", { tokens: DAILY_TOKENS }))
  assert.equal(first.ok, true)
  assert.equal(quota.reserve(run("extra")).reason, "tokens")
  first.settle({ tokens: 640, cost: 75 })
  const second = quota.reserve(run("second", { tokens: DAILY_TOKENS - 640 }), first.counts)
  assert.equal(second.ok, true)
  assert.equal(quota.reserve(run("after")).reason, "tokens")
  assert.equal(quota.reserve(run("next-day", { now: now + 86_400_000 })).ok, true)
})

test("fallback cookie counters seed a fresh instance and only the matching receipt releases its hold", () => {
  const first = createMemoryLimits().reserve(run("first", { tokens: DAILY_TOKENS }))
  assert.equal(createMemoryLimits().reserve(run("extra"), first.counts, { id: "unrelated", tokens: 0 }).reason, "tokens")
  const replacement = createMemoryLimits().reserve(run("extra"), first.counts, { id: "first", tokens: 500 })
  assert.equal(replacement.counts.tokens, 1500)
  const quota = createMemoryLimits()
  const recent = Array.from({ length: 6 }, (_, i) => ({ id: "previous-" + i, at: now }))
  assert.equal(quota.reserve(run("seventh"), { ...first.counts, tokens: 0, recent }).reason, "rate")
})

test("site reserves before admitting concurrent requests and releases only measured usage", () => {
  const quota = createMemoryLimits()
  const limit = { siteBudget: 2 * RESERVE_MICROUSD }
  const first = quota.reserve(run("first", limit))
  const second = quota.reserve(run("second", { ...limit, visitor: "two" }))
  assert.equal(first.ok && second.ok, true)
  assert.equal(quota.reserve(run("third", { ...limit, visitor: "three" })).reason, "budget")
  first.settle({ tokens: 20, cost: 10 })
  first.settle({ tokens: 20, cost: 10 })
  assert.equal(quota.reserve(run("still-full", limit)).reason, "budget")
  second.settle({ tokens: 50, cost: 30 })
  assert.equal(quota.reserve(run("third", { ...limit, visitor: "three" })).ok, true)
  assert.equal(createMemoryLimits().reserve(run("tiny", { siteBudget: 1 })).reason, "budget")
})

test("Haiku pricing includes read and write cache tokens and the long-context tier", () => {
  assert.deepEqual(usageCharge({ inputTokens: 1000, outputTokens: 200, totalTokens: 1200 }, 500, 100), { tokens: 1200, cost: 158 })
  assert.equal(usageCharge({ inputTokens: 100_001, outputTokens: 200, totalTokens: 100_201 }).cost, 50_501)
})

test("verification is time limited and fallback/continuation signatures are purpose bound", () => {
  const config = { dev: false, signingKey: Buffer.from("test signing key") }
  const id = "ad5196db-f974-49df-a907-3eaf37fa21eb"
  const session = renewSession(id, now)
  const cookie = sessionCookie(config, session, now)
  assert.match(cookie, /Path=\/api\/ask; HttpOnly; SameSite=Lax; Max-Age=86400; Secure$/)
  const value = cookie.slice("kf_ask=".length).split(";")[0]
  assert.deepEqual(sessionOf(config, value, now), session)
  assert.equal(sessionOf(config, value + "x", now), undefined)
  assert.equal(verified(session, now + 30 * 60_000), false)
  assert.equal(sessionOf(config, value, now + 86_400_000), undefined)
  const receipt = { id, visitor: id, day: "2026-12-04", tokens: 123 }
  const token = sign(config, "receipt", receipt)
  assert.deepEqual(readSigned(config, "receipt", token, receiptSchema), receipt)
  assert.equal(readSigned(config, "continuation", token, receiptSchema), undefined)
})
