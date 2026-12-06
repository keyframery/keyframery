import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../..")
const require = createRequire(import.meta.url)
const { NextRequest } = require("next/server")

function loader(overrides = {}) {
  const modules = new Map()
  return function load(file) {
    if (Object.hasOwn(overrides, file)) return overrides[file]
    if (modules.has(file)) return modules.get(file)
    const { outputText } = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    })
    const module = { exports: {} }
    new Function("require", "module", "exports", outputText)(
      (id) => {
        if (Object.hasOwn(overrides, id)) return overrides[id]
        if (id.startsWith("@/")) return load(`src/${id.slice(2)}.ts`)
        if (id.startsWith(".")) return load(path.join(path.dirname(file), id + ".ts"))
        return require(id)
      },
      module, module.exports,
    )
    modules.set(file, module.exports)
    return module.exports
  }
}

const load = loader()
const { selectAskTemplate } = load("app/api/ask/templates.ts")

test("the fixed registry defaults to Backroom and only accepts its two template IDs", () => {
  const backroom = load("app/api/ask/server/templates/backroom.ts").askTemplate
  const frontdesk = load("app/api/ask/server/templates/frontdesk.ts").askTemplate
  assert.equal(selectAskTemplate(), backroom)
  assert.equal(selectAskTemplate("backroom"), backroom)
  assert.equal(selectAskTemplate("frontdesk"), frontdesk)
  assert.equal(frontdesk.productName, "Larkspur")
  assert.equal(frontdesk.stepCap, 10)
  assert.equal(frontdesk.taskTokenCap, 150_000)
  assert.equal(frontdesk.suggestions.length, 4)
  assert.notEqual(frontdesk.taskPurpose, backroom.taskPurpose)
  for (const invalid of ["other", "", "Frontdesk", "__proto__", "constructor", null, 0, ["backroom"]]) {
    assert.equal(selectAskTemplate(invalid), undefined)
  }
})

test("Backroom keeps the exact live system prompt and configuration", () => {
  const { systemPrompt, ...config } = selectAskTemplate("backroom")
  // SHA-256 of the expanded UTF-8 system prompt on b30fb4d, including whitespace and demo shortcuts.
  assert.equal(createHash("sha256").update(systemPrompt).digest("hex"),
    "ea74fff0c1ebdca0db93ed084122b93b5d26bc880a9e8ed1bf610f5cc61f70d3")
  assert.deepEqual(config, {
    id: "backroom",
    productName: "Tideline Prints",
    refusal: "I can only help with this shop's admin.",
    suggestions: [
      { id: "receive-stock", text: "Receive 12 Pebble shore frames" },
      { id: "fulfil-order", text: "Fulfil Matteo Gallagher's order #1460" },
      { id: "out-of-stock", text: "Show out-of-stock variants" },
      { id: "paid-unshipped", text: "Show paid orders that haven't shipped" },
    ],
    stepCap: 10,
    taskTokenCap: 150_000,
    messageLength: 400,
    taskPurpose: "backroom:ask:task",
  })
  const policy = load("app/api/ask/server/policy.ts")
  assert.equal(policy.MAX_OUTPUT_TOKENS, 800)
  assert.equal(policy.MAX_HISTORY, 8)
  assert.equal(policy.MAX_PROMPT_BYTES, 72_000)
  assert.equal(policy.MAX_REQUEST_BYTES, 512_000)
})

const endpoint = "https://admin.example/api/ask"
const visitor = "ad5196db-f974-49df-a907-3eaf37fa21eb"
const auth = { dev: true, siteKey: "test-site-key", signingKey: Buffer.from("test signing key") }
const user = { id: "request-1", role: "user", parts: [{ type: "text", text: "What can you help with?" }] }

function hostedRoute() {
  const sessions = load("app/api/ask/session.ts")
  const { createMemoryLimits } = load("app/api/ask/limits.ts")
  const quota = createMemoryLimits()
  const calls = []
  const logs = []
  const loadRoute = loader({
    "@neon/ai-sdk-provider": { neon: (model) => model },
    "@site/lib/usage": { requestFacts: () => ({ country: null }) },
    "app/api/ask/session.ts": { ...sessions, askConfig: () => auth, verifyTurnstile: async () => true },
    "app/api/ask/limits.ts": { ...load("app/api/ask/limits.ts"), reserveRun: quota.reserve },
    "app/api/ask/log.ts": { recordAsk: async (entry) => logs.push(entry) },
    "app/api/ask/server/generation.ts": {
      async generateAsk({ input, headers, start, finish, observe }) {
        calls.push(input)
        await observe({ tools: ["snapshot"], text: "", failed: false })
        return Response.json({ ...start(0), ...finish(0, undefined, true) }, { headers })
      },
    },
  })
  const { POST } = loadRoute("app/api/ask/route.ts")
  let cookie = sessions.sessionCookie(auth, sessions.renewSession(visitor, Date.now()), Date.now()).split(";")[0]
  return {
    calls, logs,
    async post(body, verified = true) {
      const response = await POST(new NextRequest(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", ...(verified ? { cookie } : {}) },
        body: JSON.stringify(body),
      }))
      if (response.headers.has("set-cookie")) cookie = response.headers.get("set-cookie").split(";")[0]
      return { status: response.status, body: await response.json() }
    },
  }
}

test("the hosted route rejects an unknown template and uses Backroom when omitted", async () => {
  const { post, calls } = hostedRoute()
  for (const template of ["other", "constructor", null]) {
    const response = await post({ template, messages: [user] }, false)
    assert.equal(response.status, 400)
    assert.equal(response.body.code, "invalid")
  }
  assert.equal(calls.length, 0)
  const response = await post({ messages: [user] })
  assert.equal(response.status, 200)
  assert.equal(calls[0].systemPrompt, selectAskTemplate("backroom").systemPrompt)
})

test("hosted tasks share a visitor quota but use their own prompt, log key and signature", async () => {
  const { post, calls, logs } = hostedRoute()
  const backroom = await post({ template: "backroom", messages: [user] })
  const frontdesk = await post({ template: "frontdesk", messages: [user] })
  assert.equal(backroom.status, 200)
  assert.equal(frontdesk.status, 200)
  assert.equal(backroom.body.remainingTries, 19)
  assert.equal(frontdesk.body.remainingTries, 18)
  assert.equal(calls[1].systemPrompt, selectAskTemplate("frontdesk").systemPrompt)
  assert.equal(calls[1].refusal, selectAskTemplate("frontdesk").refusal)
  assert.equal(logs[0].visitor, logs[1].visitor)
  assert.equal(logs[1].task, `frontdesk:${logs[0].task}`)

  const continueWith = (template, continuation) => post({ template, messages: [user, {
    id: "reply-1", role: "assistant", metadata: { continuation },
    parts: [{ type: "tool-snapshot", toolCallId: "call-1", state: "output-available", input: {}, output: {} }],
  }] })
  assert.equal((await continueWith("frontdesk", backroom.body.continuation)).status, 400)
  assert.equal((await continueWith("backroom", frontdesk.body.continuation)).status, 400)
  const response = await continueWith("frontdesk", frontdesk.body.continuation)
  assert.equal(response.status, 200)
  assert.equal(response.body.step, 2)
  assert.equal(logs[2].task, logs[1].task)
})

test("a standalone Frontdesk route accepts only its own template and guards output with its own refusal", async () => {
  const frontdesk = selectAskTemplate("frontdesk")
  const isolated = loader({
    "app/api/ask/server/default-template.ts": { defaultTemplate: frontdesk },
    "app/api/ask/server/generation.ts": {
      generateAsk({ input }) {
        const { guardAnswer } = isolated("app/api/ask/server/policy.ts")
        return Response.json({ prompt: input.systemPrompt, answer: guardAnswer("<script>", input.refusal) })
      },
    },
  })
  const { createAskHandlers } = isolated("app/api/ask/server/template.ts")
  const { POST } = createAskHandlers("example/model")
  const post = (template) => POST(new Request(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages: [user], template }),
  }))
  assert.equal((await post("backroom")).status, 400)
  for (const template of [undefined, "frontdesk"]) {
    const response = await post(template)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { prompt: frontdesk.systemPrompt, answer: frontdesk.refusal })
  }
})
