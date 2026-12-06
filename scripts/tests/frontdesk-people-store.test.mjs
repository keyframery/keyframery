import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

/* Store-level guards for Frontdesk people, billing and support verbs. The verbs run against a plain
   state holder, the way Ask and agent writes reach them, without any page in front. */

const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)
const React = require("react")
const cache = new Map()

function load(file) {
  if (cache.has(file)) return cache.get(file).exports
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  const module = { exports: {} }
  cache.set(file, module)
  new Function("require", "module", "exports", outputText)(id => {
    if (id === "react") return { ...React, useMemo: (make) => make() }
    if (id === "@/components/ui/toast") return { createToaster: () => new Proxy({}, { get: () => () => {} }) }
    if (id === "./agent") return { checkStoreWrite: () => ({ ask: false }), currentAgentSource: () => null }
    if (id.startsWith(".")) {
      const base = path.resolve(path.dirname(file), id)
      const found = [".ts", ".tsx", "/index.ts"].map(ext => base + ext).find(candidate => fs.existsSync(candidate))
      return load(found)
    }
    return require(id)
  }, module, module.exports)
  return module.exports
}

const store = load(path.join(root, "store.tsx"))

function harness(prepare = (state) => state) {
  let state = prepare(store.initialState())
  const apply = (_action, update, permission) => {
    if (permission && !store.can(state, permission)) throw new Error("Your role does not have permission to make this change.")
    state = update(state)
  }
  const actions = store.useActions(apply, () => state)
  return { actions, get state() { return state }, set: (next) => { state = next } }
}

const line = (overrides = {}) => ({ id: "line-test", name: "Setup", quantity: 1, price: 10_000, ...overrides })
const draftInvoice = (state, overrides = {}) => ({
  companyId: state.companies[0].id, issuedAt: "2026-12-06T00:00:00.000Z", dueAt: "2026-12-20T00:00:00.000Z",
  lineItems: [line()], taxRate: 5, discount: 0, notes: "", currency: "USD", ...overrides,
})
const isolates = /[⁦-⁩]/g

test("1. updateInvoice keeps status, number, payment and id out of the patch", () => {
  const h = harness()
  const draft = h.state.invoices.find(row => row.status === "draft")
  const saved = h.actions.updateInvoice(draft.id, { status: "paid", number: "INV-1", paidAt: "2026-12-01T00:00:00.000Z", id: "other", notes: "Edited" })
  assert.equal(saved.id, draft.id)
  assert.equal(saved.status, "draft")
  assert.equal(saved.number, draft.number)
  assert.equal(saved.paidAt, undefined)
  assert.equal(saved.notes, "Edited")
  const sent = h.state.invoices.find(row => row.status === "sent")
  assert.equal(h.actions.updateInvoice(sent.id, { dueAt: "2026-01-01T00:00:00.000Z" }).status, "overdue")
  const paid = h.state.invoices.find(row => row.status === "paid")
  assert.throws(() => h.actions.updateInvoice(paid.id, { notes: "x" }), /can’t be edited/)
  assert.throws(() => h.actions.deleteInvoice(paid.id), /can’t be deleted/)
})

test("2. invoice money and numbering are validated on create and update, in the workspace language", () => {
  const h = harness()
  const base = draftInvoice(h.state)
  assert.throws(() => h.actions.createInvoice({ ...base, lineItems: [] }), /at least one line item/)
  assert.throws(() => h.actions.createInvoice({ ...base, lineItems: [line({ quantity: 0 })] }), /quantity above zero/)
  assert.throws(() => h.actions.createInvoice({ ...base, lineItems: [line({ quantity: Number.NaN })] }), /quantity above zero/)
  assert.throws(() => h.actions.createInvoice({ ...base, lineItems: [line({ price: -1 })] }), /price of zero or more/)
  assert.throws(() => h.actions.createInvoice({ ...base, discount: 10_001 }), /discount between zero and the subtotal/)
  assert.throws(() => h.actions.createInvoice({ ...base, discount: -1 }), /discount between zero and the subtotal/)
  assert.throws(() => h.actions.createInvoice({ ...base, taxRate: 101 }), /tax rate from 0 to 100/)
  assert.throws(() => h.actions.createInvoice({ ...base, number: h.state.invoices[0].number }), /already in use/)
  const created = h.actions.createInvoice({ ...base, status: "paid", paidAt: "2026-12-01T00:00:00.000Z" })
  assert.equal(created.status, "draft")
  assert.equal(created.paidAt, undefined)
  assert.equal(created.total, 10_500)
  assert.throws(() => h.actions.updateInvoice(created.id, { lineItems: [line({ price: 100 })], discount: 0, taxRate: 150 }), /tax rate/)
  h.set({ ...h.state, appearance: { ...h.state.appearance, language: "es" } })
  assert.throws(() => h.actions.createInvoice({ ...base, lineItems: [] }), /Añade al menos un concepto/)
  h.set({ ...h.state, appearance: { ...h.state.appearance, language: "ar" } })
  assert.throws(() => h.actions.updateInvoice(created.id, { discount: 99_999_999 }), /أدخل خصمًا/)
})

test("3. removeMember moves records, leaves conversations, events and shares, and resets lastMemberId", () => {
  const h = harness()
  const owner = h.state.session.memberId
  const dm = h.state.directMessages.find(row => row.memberIds.length === 2 && row.memberIds.some(id => id !== owner))
  const target = dm.memberIds.find(id => id !== owner)
  const file = h.state.files[0]
  const event = h.state.events[0]
  const channel = h.state.channels[0]
  h.set({
    ...h.state, lastMemberId: target,
    files: h.state.files.map(row => row.id === file.id ? { ...row, sharedWith: [...row.sharedWith, { memberId: target, access: "edit" }] } : row),
    events: h.state.events.map(row => row.id === event.id ? { ...row, attendeeIds: [...new Set([...row.attendeeIds, target])] } : row),
    channels: h.state.channels.map(row => row.id === channel.id ? { ...row, memberIds: [...new Set([...row.memberIds, target])] } : row),
  })
  const owned = h.state.contacts.filter(row => row.ownerId === target).map(row => row.id)
  h.actions.removeMember(target)
  const after = h.state
  assert.equal(after.team.some(row => row.id === target), false)
  assert.equal(after.lastMemberId, owner)
  assert.equal(after.directMessages.some(row => row.id === dm.id), false)
  assert.ok(after.directMessages.every(row => row.memberIds.length >= 2 && !row.memberIds.includes(target)))
  assert.ok(after.channels.every(row => !row.memberIds.includes(target)))
  assert.ok(after.events.every(row => !row.attendeeIds.includes(target)))
  assert.ok(after.files.every(row => row.ownerId !== target && row.sharedWith.every(share => share.memberId !== target)))
  assert.ok(owned.every(id => after.contacts.find(row => row.id === id).ownerId === owner))
  assert.ok(after.tickets.every(row => row.assigneeId !== target))
})

test("4. removeMember refuses when the remover can't edit an area that would move to them", () => {
  const h = harness()
  const permissions = h.state.roles.find(role => role.id === "admin").permissions.filter(permission => permission !== "crm:write")
  const actor = { ...h.state.team.find(row => row.role === "member"), id: "user-actor", email: "actor@larkspur.example", name: "Actor", role: "custom-manager" }
  const target = h.state.team.find(row => row.role === "support")
  const contact = h.state.contacts[0]
  h.set({
    ...h.state, contacts: h.state.contacts.map(row => row.id === contact.id ? { ...row, ownerId: target.id } : row),
    roles: [...h.state.roles, { id: "custom-manager", name: "Manager", description: "", permissions, builtIn: false }],
    team: [...h.state.team, actor], session: { memberId: actor.id, locked: false },
  })
  const before = h.state
  assert.throws(() => h.actions.removeMember(target.id), error => /CRM/.test(error.message) && error.message.includes(target.name))
  assert.equal(h.state, before)
})

test("5. role edits need every permission the role holds, keep their fields and names unique", () => {
  const h = harness()
  const custom = h.actions.createRole({ name: "Billing desk", description: "", permissions: ["billing:read", "billing:write"] })
  assert.throws(() => h.actions.createRole({ name: " billing DESK ", description: "", permissions: [] }), /already exists/)
  assert.throws(() => h.actions.duplicateRole(custom.id, "Billing desk"), /already exists/)
  assert.throws(() => h.actions.updateRole(custom.id, { name: "Sales" }), /already exists/)
  assert.equal(h.actions.duplicateRole(custom.id).name, "Billing desk copy")
  assert.equal(h.actions.duplicateRole(custom.id).name, "Billing desk copy 2")
  const saved = h.actions.updateRole(custom.id, { description: "Invoices", builtIn: true, id: "owner" })
  assert.equal(saved.id, custom.id)
  assert.equal(saved.builtIn, false)
  assert.equal(saved.description, "Invoices")
  // An actor who manages the team but lacks billing:write can't touch a role that has it.
  const permissions = h.state.roles.find(role => role.id === "admin").permissions.filter(permission => permission !== "billing:write")
  const actor = { ...h.state.team.find(row => row.role === "member"), id: "user-actor", email: "actor@larkspur.example", role: "custom-manager" }
  h.set({ ...h.state, roles: [...h.state.roles, { id: "custom-manager", name: "Manager", description: "", permissions, builtIn: false }], team: [...h.state.team, actor], session: { memberId: actor.id, locked: false } })
  assert.throws(() => h.actions.updateRole(custom.id, { permissions: ["billing:read"] }), /roles whose access you have/)
  assert.throws(() => h.actions.updateRole(custom.id, { description: "Changed" }), /roles whose access you have/)
  assert.throws(() => h.actions.deleteRole(custom.id), /roles whose access you have/)
  assert.ok(h.state.roles.some(role => role.id === custom.id))
})

test("6. ticket verbs refuse merged tickets, closed tickets take notes not replies, notes never move status", () => {
  const h = harness()
  const [from, into] = h.state.tickets.filter(row => row.status === "open" && !row.mergedIntoId)
  h.actions.mergeTickets(from.id, into.id)
  for (const write of [
    () => h.actions.setTicketStatus(from.id, "open"),
    () => h.actions.assignTicket(from.id, h.state.team[0].id),
    () => h.actions.replyToTicket(from.id, "Hello"),
    () => h.actions.updateTicket(from.id, { priority: "low" }),
  ]) assert.throws(write, /merged into another ticket/)
  const closed = h.state.tickets.find(row => row.status === "closed" && !row.mergedIntoId)
  assert.throws(() => h.actions.replyToTicket(closed.id, "Hello"), /Reopen this ticket/)
  assert.equal(h.actions.replyToTicket(closed.id, "Team note", { internal: true }).status, "closed")
  const open = h.state.tickets.find(row => row.status === "open" && !row.mergedIntoId)
  const noted = h.actions.replyToTicket(open.id, "Note", { internal: true, status: "resolved" })
  assert.equal(noted.status, "open")
  assert.equal(noted.resolvedAt, undefined)
  assert.equal(h.actions.replyToTicket(open.id, "Done", { status: "resolved" }).status, "resolved")
  const patched = h.actions.updateTicket(open.id, { priority: "urgent", status: "closed", mergedIntoId: "x", messages: [] })
  assert.equal(patched.priority, "urgent")
  assert.equal(patched.status, "resolved")
  assert.equal(patched.mergedIntoId, undefined)
  assert.ok(patched.messages.length > 0)
})

test("7. mergeTickets refuses a closed destination and keeps the earlier first response", () => {
  const h = harness()
  const closed = h.state.tickets.find(row => row.status === "closed" && !row.mergedIntoId)
  const [a, b] = h.state.tickets.filter(row => row.status !== "closed" && !row.mergedIntoId)
  assert.throws(() => h.actions.mergeTickets(a.id, closed.id), /isn’t closed/)
  h.set({ ...h.state, tickets: h.state.tickets.map(row =>
    row.id === a.id ? { ...row, firstResponseAt: "2026-11-01T09:00:00.000Z" } : row.id === b.id ? { ...row, firstResponseAt: "2026-11-03T09:00:00.000Z" } : row) })
  h.actions.mergeTickets(a.id, b.id)
  assert.equal(h.state.tickets.find(row => row.id === b.id).firstResponseAt, "2026-11-01T09:00:00.000Z")
})

test("8. subscription status and MRR only change through the guarded verbs", () => {
  const h = harness()
  const active = h.state.subscriptions.find(row => row.status === "active")
  const saved = h.actions.updateSubscription(active.id, { status: "canceled", mrr: 1, seats: 2 })
  assert.equal(saved.status, "active")
  assert.equal(saved.mrr, active.mrr)
  assert.equal(saved.seats, 2)
  assert.throws(() => h.actions.updateSubscription(active.id, { seats: 0 }), /seats/)
  const plan = h.state.plans[0]
  const base = { companyId: h.state.companies[0].id, planId: plan.id, interval: "monthly", seats: 1, startedAt: "2026-12-06T00:00:00.000Z", renewsAt: "2027-01-06T00:00:00.000Z" }
  assert.throws(() => h.actions.createSubscription({ ...base, status: "canceled" }), /active or in a trial/)
  const created = h.actions.createSubscription({ ...base, status: "trialing", mrr: 99 })
  assert.equal(created.status, "trialing")
  assert.equal(created.mrr, plan.price)
  const canceled = h.state.subscriptions.find(row => row.status === "canceled")
  assert.throws(() => h.actions.pauseSubscription(canceled.id), /can’t be paused/)
  assert.throws(() => h.actions.resumeSubscription(canceled.id), /can’t be resumed/)
  assert.throws(() => h.actions.updateSubscription(canceled.id, { seats: 3 }), /can’t be changed/)
})

test("10. interpolated names sit in Unicode isolates", () => {
  const { storeText, isolate, stripIsolates } = load(path.join(root, "store-messages.ts"))
  assert.equal(isolate("Maya Chen"), "⁨Maya Chen⁩")
  assert.equal(isolate(3), "3")
  const text = storeText("ar", "A role named {name} already exists.", { name: "Billing" })
  assert.ok(text.includes("⁨Billing⁩"))
  assert.equal(stripIsolates(text).match(isolates), null)
})

test("seeded ticket histories follow their public reply order and use billing-cycle-relative dates", () => {
  const { state } = harness()
  for (const ticket of state.tickets) {
    const publicReply = ticket.messages.find(message => !message.internal && message.authorId !== ticket.contactId)
    assert.equal(publicReply?.at, ticket.firstResponseAt, String(ticket.number))
    assert.equal(ticket.messages[0].at, ticket.createdAt)
    assert.deepEqual(ticket.messages.map(message => message.at), ticket.messages.map(message => message.at).sort())
  }
  const reminders = state.tickets.find(ticket => ticket.number === 1029)
  assert.equal(reminders.firstResponseAt, undefined)
  assert.match(reminders.messages.at(-1).body, /whether its reminder is queued/)
  const answered = state.tickets.find(ticket => ticket.number === 1041)
  assert.ok(answered.firstResponseAt)
  assert.match(answered.messages.at(2).body, /If we save the series again/)
  for (const number of [1026, 1014]) {
    const ticket = state.tickets.find(ticket => ticket.number === number)
    assert.match(ticket.subject, /latest invoice/)
    assert.doesNotMatch(ticket.messages.map(message => message.body).join(" "), /November|December/)
  }
})
