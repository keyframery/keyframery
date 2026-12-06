import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")

/* Pages the route table imports. The tests read only its nav badges. */
const pageStubs = { "./app-routes": { appRoutes: [] }, "./errors": { errorCodes: [] } }
for (const id of ["./auth", "./dashboard", "./settings", "./notifications", "./utility"]) pageStubs[id] = {}

function loader(replace = (source) => source) {
  const cache = new Map()
  function load(entry) {
    const file = [".ts", ".tsx"].map((ext) => entry + ext).find((candidate) => fs.existsSync(candidate))
    if (cache.has(file)) return cache.get(file).exports
    const module = { exports: {} }
    cache.set(file, module)
    const { outputText } = ts.transpileModule(replace(fs.readFileSync(file, "utf8"), file), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    })
    new Function("require", "module", "exports", outputText)((id) => {
      if (id === "@/components/ui/toast") return { createToaster: () => ({ success() {}, error() {} }) }
      if (id === "./agent") return { checkStoreWrite: () => ({ ask: false }), currentAgentSource: () => "programmatic" }
      if (file.endsWith("routes.tsx") && pageStubs[id]) return pageStubs[id]
      if (id.startsWith("@/")) return {}
      return id.startsWith(".") ? load(path.resolve(path.dirname(file), id)) : require(id)
    }, module, module.exports)
    return module.exports
  }
  return (name) => load(path.join(root, name))
}

function mountStore(load) {
  const { StoreProvider, useStore } = load("store")
  let store
  const Capture = () => ((store = useStore()), null)
  renderToStaticMarkup(React.createElement(StoreProvider, null, React.createElement(Capture)))
  return { actions: store.actions, state: () => store.checkpoint().state }
}

const email = "dana@example.test"
const authState = { team: [{ id: "dana", email, status: "active" }], passwords: {}, accounts: { dana: { twoStep: true } } }

/* The mock adapter pauses like a network call; the tests skip the pause. */
const instant = (source) => source.replace("const wait = (ms = 450) =>", "const wait = (ms = 0) =>")

test("2: the sample code works only in demo mode, and a challenge ends after five wrong codes", async () => {
  const live = loader(instant)("auth-service")
  const off = loader((source) => instant(source).replace("export const DEMO_MODE = true", "export const DEMO_MODE = false"))("auth-service")
  assert.equal(live.DEMO_PASSWORD, "larkspur-2026")
  assert.equal(await live.checkSecondFactor(live.DEMO_CODE), true)
  assert.equal(await off.checkSecondFactor(off.DEMO_CODE), false)

  const auth = live.createMockAuthService()
  const token = (await auth.signIn(authState, email, live.DEMO_PASSWORD)).challenge
  for (let miss = 1; miss < 5; miss++) {
    assert.equal((await auth.verifyCode(authState, token, "000000", "two-step")).error, "That code isn't right. Check it and try again.")
  }
  assert.equal((await auth.resendCode(authState, token, "two-step")).ok, true, "a resend keeps the count")
  assert.equal((await auth.verifyCode(authState, token, "000000", "two-step")).error, "Too many tries. Request a new code.")
  assert.equal((await auth.verifyCode(authState, token, live.DEMO_CODE, "two-step")).ok, false, "the ended challenge stays closed")

  const fresh = (await auth.signIn(authState, email, live.DEMO_PASSWORD)).challenge
  assert.equal((await auth.verifyCode(authState, fresh, live.DEMO_CODE, "two-step")).ok, true)

  const offAuth = off.createMockAuthService()
  const offToken = (await offAuth.signIn(authState, email, off.DEMO_PASSWORD)).challenge
  assert.equal((await offAuth.verifyCode(authState, offToken, off.DEMO_CODE, "two-step")).ok, false)
})

test("3: turning off two-step needs the current password or a valid code", async () => {
  const { confirmIdentity, DEMO_CODE, DEMO_PASSWORD } = loader()("auth-service")
  assert.equal(await confirmIdentity(authState, email, ""), false)
  assert.equal(await confirmIdentity(authState, email, "wrong-password"), false)
  assert.equal(await confirmIdentity(authState, email, "123456"), false)
  assert.equal(await confirmIdentity(authState, email, DEMO_PASSWORD), true)
  assert.equal(await confirmIdentity(authState, email, DEMO_CODE), true)
  const changed = { ...authState, passwords: { [email]: "new-pass-1!" } }
  assert.equal(await confirmIdentity(changed, email, DEMO_PASSWORD), false)
  assert.equal(await confirmIdentity(changed, email, "new-pass-1!"), true)

  const dialog = fs.readFileSync(path.join(root, "settings-security.tsx"), "utf8")
  const body = dialog.slice(dialog.indexOf("function DisableTwoStepDialog"), dialog.indexOf("function TwoStepDialog"))
  assert.ok(body.indexOf("confirmIdentity(") > 0 && body.indexOf("confirmIdentity(") < body.indexOf("setTwoStep(false)"))
})

test("4: sign-up stops at the plan's seat limit and leaves the team as it was", () => {
  const load = loader()
  const { SeatLimitError } = load("store")
  const { actions, state } = mountStore(load)
  const plan = state().plans.find(({ id }) => id === state().workspacePlanId)
  const room = plan.seats - state().team.length
  assert.ok(room >= 0)
  for (let i = 0; i < room; i++) actions.registerMember({ name: `Seat ${i}`, email: `seat-${i}@example.test`, password: "pass-1234!" })
  const full = state()
  assert.equal(full.team.length, plan.seats)
  assert.throws(() => actions.registerMember({ name: "One more", email: "one-more@example.test", password: "pass-1234!" }), SeatLimitError)
  assert.equal(state(), full)
})

test("12: a new API key's token comes back once and only its prefix is kept", () => {
  const load = loader()
  const { actions, state } = mountStore(load)
  assert.ok(state().apiKeys.every((key) => !("token" in key)))
  const issued = actions.createApiKey({ name: "Reporting", scopes: ["contacts:read"] })
  assert.match(issued.token, /^lk_demo_[0-9a-f]{32}$/)
  const stored = state().apiKeys.find(({ id }) => id === issued.id)
  assert.equal(stored.prefix, issued.token.slice(0, 12))
  assert.equal("token" in stored, false)
  assert.equal(JSON.stringify(state()).includes(issued.token), false)
  actions.revokeApiKey(issued.id)
  assert.ok(state().apiKeys.find(({ id }) => id === issued.id).revokedAt)

  const page = fs.readFileSync(path.join(root, "settings-access.tsx"), "utf8")
  assert.equal(/copy\(key\)/.test(page), false, "no per-row Copy")
})

test("15: search and badges cover only the viewer's channels, DMs and mailbox", () => {
  const load = loader()
  const { actions, state } = mountStore(load)
  const { searchRecords } = load("search-records")
  const { viewerConversations, viewerMail } = load("viewer-records")
  const { nav } = load("routes")
  const badge = Object.fromEntries(nav.flatMap(({ items }) => items).filter((item) => item.badge).map((item) => [item.to, item.badge]))
  const start = state()

  assert.equal(badge["/mail"](start), viewerMail(start).filter((thread) => thread.folder === "inbox" && thread.unread).length)
  const archived = viewerMail(start).find((thread) => thread.folder === "inbox" && thread.unread)
  actions.moveMail(archived.id, "archive")
  assert.equal(badge["/mail"](state()), badge["/mail"](start) - 1, "unread outside the Inbox doesn't count")

  const secret = start.channels.find((channel) => channel.private)
  assert.ok(searchRecords(start).some((record) => record.id === secret.id), "members find their private channels")
  const outsider = start.team.find((person) => person.status === "active" && !secret.memberIds.includes(person.id))
  actions.signIn(outsider.id)
  const now = state()
  const visible = viewerConversations(now, [...now.channels, ...now.directMessages])
  assert.ok(visible.every((row) => row.memberIds.includes(outsider.id)))
  assert.deepEqual(searchRecords(now).filter((record) => record.group === "Chat").map((record) => record.id), visible.map((row) => row.id))
  assert.equal(searchRecords(now).some((record) => record.id === secret.id), false)
  assert.equal(badge["/chat"](now), visible.reduce((sum, row) => sum + row.unread, 0))
  const mailbox = new Set(viewerMail(now).map(({ id }) => id))
  assert.ok(searchRecords(now).filter((record) => record.group === "Mail" && record.to.startsWith("/mail/")).every((record) => mailbox.has(record.id)))
  assert.ok(viewerMail(now).length < now.mailThreads.length)
})

test("16: deleting a chat message keeps its replies and marks them", () => {
  const load = loader()
  const { actions, state } = mountStore(load)
  const channel = state().channels.find((row) => row.memberIds.includes(state().session.memberId))
  const original = actions.postMessage(channel.id, "Original")
  const reply = actions.postMessage(channel.id, "Reply", { replyToId: original.id })
  const nested = actions.postMessage(channel.id, "Reply to the reply", { replyToId: reply.id })
  actions.deleteMessage(channel.id, original.id)
  const messages = state().channels.find((row) => row.id === channel.id).messages
  assert.equal(messages.some((row) => row.id === original.id), false)
  assert.deepEqual(messages.find((row) => row.id === reply.id), { ...reply, replyToId: undefined, replyToDeleted: true })
  assert.equal(messages.find((row) => row.id === nested.id).replyToId, reply.id)
})

test("11: CSV cells quote line breaks and defuse formulas in text", () => {
  const { csvCell } = loader()("kit")
  assert.equal(csvCell("a\rb"), '"a\rb"')
  assert.equal(csvCell("=SUM(A1)"), "'=SUM(A1)")
  assert.equal(csvCell(" +1"), "' +1")
  assert.equal(csvCell("@cmd"), "'@cmd")
  assert.equal(csvCell("-123.45"), "-123.45")
  assert.equal(csvCell("\tx"), "'\tx")
  assert.equal(csvCell("-2, then"), `"'-2, then"`)
  assert.equal(csvCell(-1200), "-1200")
  assert.equal(csvCell("Plain"), "Plain")
})
