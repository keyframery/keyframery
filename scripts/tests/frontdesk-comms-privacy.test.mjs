import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)
const React = require("react")
const cache = new Map()
// Store actions are a memoised hook; outside React the memo simply runs once.
const fakeReact = { ...React, default: React, useMemo: (create) => create(), useCallback: (callback) => callback }

function load(file) {
  const resolved = [".ts", ".tsx", "/index.ts"].map(ext => file + ext).find(candidate => fs.existsSync(candidate))
  if (cache.has(resolved)) return cache.get(resolved).exports
  let { outputText } = ts.transpileModule(fs.readFileSync(resolved, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  if (resolved.endsWith("/store.tsx")) outputText += "\nexports.__useActions = useActions;"
  const module = { exports: {} }
  cache.set(resolved, module)
  new Function("require", "module", "exports", outputText)(id => {
    if (id === "react") return fakeReact
    if (id === "@/components/ui/toast") return { createToaster: () => ({ success() {}, error() {} }) }
    if (id === "./agent") return { checkStoreWrite: () => ({}), currentAgentSource: () => null }
    return id.startsWith(".") ? load(path.resolve(path.dirname(resolved), id)) : require(id)
  }, module, module.exports)
  return module.exports
}

const store = load(path.join(root, "store"))
const { inMailbox, mailboxFolder, sentBy, visibleAddresses } = load(path.join(root, "mail-data"))
const { searchRecords } = load(path.join(root, "search-records"))

function workspace() {
  let state = store.initialState()
  const apply = (_action, update, permission) => {
    if (permission && !store.can(state, permission)) throw new Error("permission")
    state = update(state)
  }
  const actions = store.__useActions(apply, () => state)
  const team = state.team
  return {
    actions,
    get state() { return state },
    as(member, language = "en") {
      state = { ...state, session: { memberId: member.id, locked: false }, appearance: { ...state.appearance, language } }
    },
    alice: team[0], bob: team[1], carol: team[4],
  }
}

test("a draft stays with its author: recipients can't see, search, edit, send or move it", () => {
  const w = workspace()
  w.as(w.alice)
  const id = w.actions.sendMail({ to: [w.bob.email], subject: "Offer letter", body: "<p>Draft</p>", draft: true })
  const draft = w.state.mailThreads.find(row => row.id === id)
  assert.ok(inMailbox(draft, w.alice.email))
  assert.equal(inMailbox(draft, w.bob.email), false)

  w.as(w.bob)
  assert.equal(searchRecords(w.state).some(record => record.id === id), false, "⌘K hides another person's draft")
  const blocked = /isn’t in your mailbox/
  assert.throws(() => w.actions.sendMail({ threadId: id, to: [w.alice.email], subject: "Offer letter", body: "<p>Sent by Bob</p>" }), blocked)
  assert.throws(() => w.actions.moveMail([id], "trash"), blocked)
  assert.throws(() => w.actions.markMailRead(id, false), blocked)
  assert.throws(() => w.actions.starMail(id, true), blocked)
  assert.throws(() => w.actions.labelMail([id], [w.state.mailLabels[0].id], "add"), blocked)
  assert.throws(() => w.actions.deleteMail([id]), blocked)
  w.as(w.bob, "es")
  assert.throws(() => w.actions.deleteMail([id]), /no está en tu buzón/, "the error follows the language")
  assert.equal(w.state.mailThreads.find(row => row.id === id).messages.length, 1)
})

test("sent mail is in the sender's Sent and the recipient's Inbox, and Bcc stays the sender's", () => {
  const w = workspace()
  w.as(w.alice)
  const id = w.actions.sendMail({ to: [w.bob.email], bcc: [w.carol.email], subject: "Rollout plan", body: "<p>Plan</p>" })
  const thread = w.state.mailThreads.find(row => row.id === id)
  assert.equal(thread.folder, "sent")
  assert.equal(mailboxFolder(thread, w.alice.email), "sent")
  assert.ok(sentBy(thread, w.alice.email))
  assert.equal(mailboxFolder(thread, w.bob.email), "inbox")
  assert.equal(sentBy(thread, w.bob.email), false, "not in Bob's Sent")
  assert.ok(visibleAddresses(thread.messages[0], w.alice.email).includes(w.carol.email))
  assert.equal(visibleAddresses(thread.messages[0], w.bob.email).includes(w.carol.email), false)

  w.as(w.bob)
  const record = searchRecords(w.state).find(row => row.id === id)
  assert.ok(record, "Bob finds the mail he received")
  assert.equal(record.keywords.some(word => word.includes(w.carol.email)), false, "Bob can't search by Alice's Bcc")
  w.actions.starMail(id, true)
  assert.equal(w.state.mailThreads.find(row => row.id === id).starred, true, "recipients can act on their own mail")
  w.as(w.alice)
  assert.ok(searchRecords(w.state).find(row => row.id === id).keywords.includes(w.carol.email), "the sender can")
})

test("another teammate's seeded mail never reaches the demo account", () => {
  const w = workspace()
  w.as(w.alice)
  const foreign = w.state.mailThreads.filter(row => !inMailbox(row, w.alice.email))
  assert.ok(foreign.length >= 2)
  const ids = new Set(searchRecords(w.state).map(row => row.id))
  assert.equal(foreign.some(row => ids.has(row.id)), false)
  assert.throws(() => w.actions.markMailRead(foreign[0].id), /isn’t in your mailbox/)
})

test("chat verbs stay inside the viewer's conversations", () => {
  const w = workspace()
  w.as(w.alice)
  const leadership = w.state.channels.find(row => row.id === "channel-leadership")
  assert.equal(leadership.memberIds.includes(w.alice.id), false)
  assert.equal(searchRecords(w.state).some(row => row.id === leadership.id), false, "⌘K hides the private channel")
  assert.throws(() => w.actions.readConversation(leadership.id), /aren’t a member/)
  assert.throws(() => w.actions.postMessage(leadership.id, "Hello"))
  assert.throws(() => w.actions.startDirectMessage(w.alice.id), /other than yourself/)
  const invited = w.state.team.find(member => member.status !== "active")
  if (invited) assert.throws(() => w.actions.startDirectMessage(invited.id), /can’t receive messages/)

  const dm = w.actions.startDirectMessage(w.bob.id)
  assert.equal(w.actions.startDirectMessage(w.bob.id), dm, "an existing DM is reused")
  w.as(w.carol)
  assert.throws(() => w.actions.readConversation(dm), /aren’t a member/)
})

test("reaction chips keep their order when toggled", () => {
  const w = workspace()
  w.as(w.alice)
  const channel = w.state.channels[0]
  const message = channel.messages[0]
  const emojis = () => w.state.channels[0].messages[0].reactions.map(reaction => reaction.emoji)
  w.actions.reactToMessage(channel.id, message.id, "🎉")
  w.actions.reactToMessage(channel.id, message.id, "✅")
  assert.deepEqual(emojis(), ["👍", "🎉", "✅"])
  w.actions.reactToMessage(channel.id, message.id, "👍")
  assert.deepEqual(emojis(), ["👍", "🎉", "✅"], "joining an existing chip keeps its place")
  w.actions.reactToMessage(channel.id, message.id, "🎉")
  assert.deepEqual(emojis(), ["👍", "✅"], "an emptied chip drops out")
})
