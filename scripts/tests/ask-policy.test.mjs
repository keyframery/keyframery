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
const { createMemoryLimits, DAILY_SITE_MICROUSD, DAILY_TASKS, fitsTaskInput, RESERVE_MICROUSD, TASK_INPUT_TOKENS, usageCost } = load("app/api/ask/limits.ts")
const { continuationSchema, readSigned, renewSession, sessionCookie, sessionOf, sign, verified } = load("app/api/ask/session.ts")
const now = Date.UTC(2026, 11, 4, 12)
const run = (id, options) => ({
  task: id, step: 1, now, visitor: "visitor", siteBudget: DAILY_SITE_MICROUSD, ...options,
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
  for (let i = 0; i < 6; i += 1) assert.equal(quota.reserve(run("task-" + i, { now: now + i })).ok, true)
  for (let step = 2; step <= 10; step += 1) assert.equal(quota.reserve(run("task-0", { step, now: now + 8 })).ok, true)
  assert.equal(quota.reserve(run("task-0", { step: 4, now: now + 9 })).reason, "replay")
  assert.deepEqual(quota.reserve(run("excess", { now: now + 59_999 })), { ok: false, reason: "rate", retryAfter: 1 })
  assert.equal(quota.reserve(run("next", { now: now + 60_000 })).ok, true)
  assert.equal(quota.reserve(run("other", { visitor: "different" })).ok, true)
})

test("the visitor gets 20 tasks per UTC day, including with signed fallback counts", () => {
  const quota = createMemoryLimits()
  let last
  for (let i = 0; i < DAILY_TASKS; i += 1) {
    last = quota.reserve(run("task-" + i, { now: now + i * 60_000 }))
    assert.equal(last.counts.tasks, i + 1)
  }
  const later = now + DAILY_TASKS * 60_000
  assert.equal(quota.reserve(run("task-19", { now: later, step: 2 })).ok, true)
  assert.equal(quota.reserve(run("excess", { now: later })).reason, "daily")
  assert.equal(createMemoryLimits().reserve(run("excess", { now: later }), last.counts).reason, "daily")
  const next = quota.reserve(run("next-day", { now: now + 86_400_000 }), last.counts)
  assert.equal(next.counts.tasks, 1)
})

test("the 150K per-task cap reserves remaining input before another generation", () => {
  assert.equal(fitsTaskInput(75_000, 50_000), true)
  assert.equal(fitsTaskInput(125_000, 25_001), false)
  assert.equal(fitsTaskInput(TASK_INPUT_TOKENS - 1, 1), true)
  assert.equal(fitsTaskInput(TASK_INPUT_TOKENS, 1), false)
  assert.equal(fitsTaskInput(0, 25_001), true)
})

test("site reserves before admitting concurrent requests and releases only measured usage", () => {
  const quota = createMemoryLimits()
  const limit = { siteBudget: 2 * RESERVE_MICROUSD }
  const first = quota.reserve(run("first", limit))
  const second = quota.reserve(run("second", { ...limit, visitor: "two" }))
  assert.equal(first.ok && second.ok, true)
  assert.equal(quota.reserve(run("third", { ...limit, visitor: "three" })).reason, "budget")
  first.settle(10)
  first.settle(10)
  assert.equal(quota.reserve(run("still-full", limit)).reason, "budget")
  second.settle(30)
  assert.equal(quota.reserve(run("third", { ...limit, visitor: "three" })).ok, true)
  assert.equal(createMemoryLimits().reserve(run("tiny", { siteBudget: 1 })).reason, "budget")
})

test("Haiku pricing includes read and write cache tokens and the long-context tier", () => {
  assert.equal(usageCost({ inputTokens: 1000, outputTokens: 200, totalTokens: 1200 }, 500, 100), 158)
  assert.equal(usageCost({ inputTokens: 100_001, outputTokens: 200, totalTokens: 100_201 }), 50_501)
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
  const continuation = { visitor: id, prompt: "hash", step: 2, expires: now + 60_000, inputTokens: 123 }
  const token = sign(config, "continuation", continuation)
  assert.deepEqual(readSigned(config, "continuation", token, continuationSchema), continuation)
  assert.equal(readSigned(config, "session", token, continuationSchema), undefined)
  assert.equal(sessionOf(config, sign(config, "session", { ...session, counts: { tokens: 123 } }), now).id, id)
})

const { retryGeneration } = load("app/api/ask/generation.ts")
const total = async (iterable) => {
  const parts = []
  for await (const chunk of iterable) parts.push(chunk)
  return parts
}
const streamError = { type: "error", errorText: "upstream" }
const toolInput = { type: "tool-input-available", toolCallId: "call", toolName: "act", input: {} }
const finish = { type: "finish", finishReason: "stop" }

test("an upstream failure before a tool retries once within the same generation", async () => {
  const attempts = []
  const output = await total(retryGeneration(async function* (attempt) {
    attempts.push(attempt)
    yield { type: "start", messageId: "attempt-" + attempt }
    if (attempt === 0) {
      yield { type: "tool-input-start", toolName: "act", toolCallId: "incomplete" }
      yield streamError
    } else {
      yield toolInput
      yield finish
    }
  }, () => true, "unavailable"))
  assert.deepEqual(attempts, [0, 1])
  assert.deepEqual(output, [{ type: "start", messageId: "attempt-1" }, toolInput, finish])
})

test("a streamed tool is never replayed and the allowance can veto retry", async () => {
  let attempts = 0
  const stream = async function* () {
    attempts++
    yield toolInput
    yield streamError
  }
  assert.deepEqual(await total(retryGeneration(stream, () => true, "unavailable")), [toolInput, streamError])
  assert.equal(attempts, 1)
  const fail = async function* () {
    attempts++
    yield streamError
  }
  assert.deepEqual(await total(retryGeneration(fail, () => false, "unavailable")), [streamError])
  assert.equal(attempts, 2)
  assert.deepEqual(await total(retryGeneration(fail, () => true, "unavailable")), [streamError])
  assert.equal(attempts, 4)
})
