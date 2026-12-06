import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

/* Frontdesk's CRM writes, headless: the store's actions run against its real reducer logic, with React's hooks
   reduced to plain values so every write lands in the store's own `latest` state. */

const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)
const cache = new Map()

const react = {
  createContext: () => ({}),
  useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
  useRef: (current) => ({ current }),
  useCallback: (fn) => fn,
  useMemo: (fn) => fn(),
  useContext: () => null,
}
const quiet = new Proxy({}, { get: () => () => {} })

function load(name) {
  const file = [".ts", ".tsx"].map(ext => path.join(root, name + ext)).find(file => fs.existsSync(file))
  if (cache.has(file)) return cache.get(file).exports
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  const module = { exports: {} }
  cache.set(file, module)
  new Function("require", "module", "exports", outputText)(id => {
    if (id === "react") return react
    if (id === "@/components/ui/toast") return { createToaster: () => quiet }
    if (id === "./agent") return { checkStoreWrite: () => ({ ask: false }), currentAgentSource: () => "user" }
    return id.startsWith("./") ? load(path.join(path.dirname(path.relative(root, file)), id)) : require(id)
  }, module, module.exports)
  return module.exports
}

const { StoreProvider } = load("store")
const { today, addDays, closeDateAt } = load("crm-values")

function store() {
  const { actions, checkpoint } = StoreProvider({ children: null }).props.value
  return { actions, get state() { return checkpoint().state } }
}

const future = () => closeDateAt(addDays(today(), 14))
const past = () => closeDateAt(addDays(today(), -1))
const companyDraft = (overrides) => ({
  name: "Quillfeather Dental", domain: "quillfeather-dental.example", industry: "Dental", status: "prospect", size: 4, ownerId: "member-001",
  createdAt: "2026-12-06T14:00:00.000Z", description: "", address: { line1: "", city: "", postcode: "", country: "United States" },
  ...overrides,
})
const leadDraft = (overrides) => ({
  name: "Ada Park", email: "ada@quillfeather-dental.example", company: "Quillfeather Dental", title: "Owner", source: "website", status: "new",
  ownerId: "member-001", notes: "", createdAt: "2026-12-06T14:00:00.000Z", ...overrides,
})

test("companies refuse a duplicate name or domain, trimmed and case-insensitive, on create, update and a double submit", () => {
  const { actions, state } = store()
  const [first, second] = state.companies
  assert.throws(() => actions.createCompany(companyDraft({ name: `  ${first.name.toUpperCase()} ` })), /A company with this name already exists\./)
  assert.throws(() => actions.createCompany(companyDraft({ domain: ` ${first.domain.toUpperCase()}` })), /Another company uses this domain\./)
  actions.createCompany(companyDraft())
  assert.throws(() => actions.createCompany(companyDraft()), /A company with this name already exists\./)
  assert.throws(() => actions.updateCompany(second.id, { name: first.name.toLowerCase() }), /already exists/)
  assert.throws(() => actions.updateCompany(second.id, { domain: first.domain }), /uses this domain/)
  actions.updateCompany(first.id, { name: ` ${first.name} `.toLowerCase(), domain: first.domain })
})

test("store refusals follow the workspace language", () => {
  const { actions, state } = store()
  actions.setAppearance({ language: "es" })
  assert.throws(() => actions.createCompany(companyDraft({ name: state.companies[0].name })), /Ya existe una empresa con este nombre\./)
  actions.setAppearance({ language: "ar" })
  assert.throws(() => actions.createCompany(companyDraft({ name: state.companies[0].name })), /توجد شركة/)
})

test("a lead can't reuse an open lead's email, but may reuse a converted one's", () => {
  const s = store()
  const open = s.state.leads.find((lead) => lead.status !== "converted")
  const converted = s.state.leads.find((lead) => lead.status === "converted")
  assert.throws(() => s.actions.createLead(leadDraft({ email: ` ${open.email.toUpperCase()} ` })), /An open lead already uses this email\./)
  s.actions.createLead(leadDraft())
  assert.throws(() => s.actions.createLead(leadDraft()), /An open lead already uses this email\./)
  if (converted) s.actions.createLead(leadDraft({ email: converted.email }))
})

test("deals and lead conversion refuse a past close date or an amount over $1,000,000,000", () => {
  const s = store()
  const deal = s.state.deals[0]
  const draft = { ...deal, id: undefined, name: "Past deal", expectedCloseAt: past() }
  assert.throws(() => s.actions.createDeal(draft), /Choose today or a later date\./)
  assert.throws(() => s.actions.createDeal({ ...draft, expectedCloseAt: future(), value: 100_000_000_001 }), /up to \$1,000,000,000/)
  s.actions.createDeal({ ...draft, expectedCloseAt: future() })
  const lead = s.actions.createLead(leadDraft({ status: "qualified" }))
  assert.throws(() => s.actions.convertLead(lead.id, { value: 100_00, expectedCloseAt: past() }), /Choose today or a later date\./)
  assert.equal(s.state.leads.find((row) => row.id === lead.id).status, "qualified")
})

test("deleting a contact is refused while an open deal or ticket names them, and otherwise unlinks them everywhere", () => {
  const s = store()
  const open = new Set(s.state.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
  const busy = s.state.deals.find((deal) => deal.contactId && open.has(deal.stageId))
  assert.throws(() => s.actions.deleteContact(busy.contactId), /This contact still has open deals or tickets\./)
  assert.ok(s.state.contacts.some((row) => row.id === busy.contactId))

  const free = s.state.contacts.find((person) => !s.state.tickets.some((row) => row.contactId === person.id)
    && !s.state.deals.some((row) => row.contactId === person.id && open.has(row.stageId)))
  const closed = s.state.dealStages.find((stage) => stage.kind === "won")
  const company = s.state.companies.find((row) => row.id === free.companyId) ?? s.state.companies[0]
  const deal = s.actions.createDeal({ ...s.state.deals[0], id: undefined, name: "Closed", companyId: company.id, contactId: free.id, stageId: closed.id, expectedCloseAt: future() })
  const activity = s.actions.createActivity({ ...s.state.activities[0], id: undefined, contactId: free.id })
  const task = s.actions.createTask({ ...s.state.tasks[0], id: undefined, contactId: free.id })
  s.actions.deleteContact(free.id)
  const { state } = s
  assert.equal(state.contacts.some((row) => row.id === free.id), false)
  for (const rows of [state.deals, state.activities, state.invoices, state.tasks, state.notes, state.leads]) {
    assert.equal(rows.some((row) => row.contactId === free.id), false)
  }
  assert.equal(state.deals.find((row) => row.id === deal.id).companyId, company.id)
  assert.equal(state.activities.find((row) => row.id === activity.id).contactId, undefined)
  assert.equal(state.tasks.find((row) => row.id === task.id).contactId, undefined)
})

test("deleting a company also clears it from activities and tasks", () => {
  const s = store()
  const org = s.actions.createCompany(companyDraft())
  const activity = s.actions.createActivity({ ...s.state.activities[0], id: undefined, dealId: undefined, contactId: undefined, companyId: org.id })
  const task = s.actions.createTask({ ...s.state.tasks[0], id: undefined, companyId: org.id })
  s.actions.deleteCompany(org.id)
  assert.equal(s.state.activities.find((row) => row.id === activity.id).companyId, undefined)
  assert.equal(s.state.tasks.find((row) => row.id === task.id).companyId, undefined)
})

test("converting a lead links an existing contact by email, then by name at the same company", () => {
  const s = store()
  const person = s.state.contacts[0]
  const company = s.state.companies.find((row) => row.id === person.companyId)
  const contacts = s.state.contacts.length

  const byEmail = s.actions.createLead(leadDraft({ name: "Someone Else", email: person.email.toUpperCase(), company: "Another Clinic", status: "qualified" }))
  assert.equal(s.actions.convertLead(byEmail.id, { value: 500_00, expectedCloseAt: future() }).contactId, person.id)

  const byName = s.actions.createLead(leadDraft({ name: ` ${person.name.toLowerCase()}`, email: "new.address@elsewhere.example", company: company.name, status: "qualified" }))
  const result = s.actions.convertLead(byName.id, { value: 500_00, expectedCloseAt: future() })
  assert.equal(result.contactId, person.id)
  assert.equal(s.state.contacts.length, contacts)
  assert.equal(s.state.deals.find((row) => row.id === result.dealId).name, `${company.name} · Clinic rollout`)

  const stranger = s.actions.createLead(leadDraft({ name: person.name, email: "third@elsewhere.example", company: "Another Clinic", status: "qualified" }))
  assert.notEqual(s.actions.convertLead(stranger.id, { value: 500_00, expectedCloseAt: future() }).contactId, person.id)
  assert.equal(s.state.contacts.length, contacts + 1)
})

test("typed amounts and dates", () => {
  const { parseUsd, typedDay } = load("crm-values")
  assert.deepEqual(parseUsd("1,250"), { cents: 125_000 })
  assert.deepEqual(parseUsd("$1250.5"), { cents: 125_050 })
  assert.deepEqual(parseUsd("$ .75"), { cents: 75 })
  assert.deepEqual(parseUsd("1,000,000,000"), { cents: 100_000_000_000 })
  assert.deepEqual(parseUsd("1,000,000,000.01"), { error: "tooLarge" })
  for (const text of ["", "0", "12,50", "1.234", "-5", "$", "1e3"]) assert.deepEqual(parseUsd(text), { error: "invalid" }, text)
  assert.equal(typedDay("12/01/2026"), "2026-12-01")
  assert.equal(typedDay("٠١/٠٢/٢٠٢٧"), "2027-01-02")
  assert.equal(typedDay("2026-02-30"), null)
})

test("last contact includes a call logged after the seed clock and uses completion time", () => {
  const s = store()
  const { lastContactAt } = load("crm-values")
  const at = "2026-12-06T18:00:00.000Z"
  const draft = {
    ownerId: s.state.team[0].id, contactId: s.state.contacts[0].id,
    body: "", title: "Contacted the clinic", createdAt: "2026-12-06T14:30:00.000Z",
  }
  s.actions.logActivity({ ...draft, type: "call", completedAt: at })
  s.actions.logActivity({ ...draft, type: "meeting", completedAt: "2026-12-06T20:30:00+04:00" })
  s.actions.logActivity({ ...draft, type: "note", completedAt: "2026-12-06T18:30:00.000Z" })
  s.actions.logActivity({ ...draft, type: "call", completedAt: "2026-12-07T08:00:00.000Z" })
  assert.equal(lastContactAt(s.state.activities.filter(row => row.contactId === draft.contactId), Date.parse("2026-12-06T19:00:00Z")), at)
})
