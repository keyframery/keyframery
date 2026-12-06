import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

// Frontdesk's store verbs guard their own inputs, because Ask and agents call them without the page's forms.
const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)

/* Just enough React to run StoreProvider once and read the store it hands to its context. */
const react = {
  useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
  useRef: (current) => ({ current }),
  useCallback: (callback) => callback,
  useMemo: (factory) => factory(),
  useContext: () => null,
  createContext: () => ({}),
}
const jsx = (type, props) => ({ type, props })

function createStore() {
  const modules = new Map()
  function load(name) {
    const file = [".ts", ".tsx", "/index.ts"].map((ext) => path.join(root, name + ext)).find((candidate) => fs.existsSync(candidate))
    if (modules.has(file)) return modules.get(file).exports
    const module = { exports: {} }
    modules.set(file, module)
    const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    })
    const base = path.dirname(path.relative(root, file))
    new Function("require", "module", "exports", outputText)((id) => {
      if (id === "react") return { ...react, default: react }
      if (id === "react/jsx-runtime") return { jsx, jsxs: jsx, Fragment: "Fragment" }
      if (id === "@/components/ui/toast") return { createToaster: () => ({ success() {}, error() {} }) }
      if (id === "./agent") return { checkStoreWrite: () => ({ ask: false }), currentAgentSource: () => undefined }
      if (id.startsWith("./")) return load(path.join(base, id.slice(2)))
      return require(id)
    }, module, module.exports)
    return module.exports
  }
  const { StoreProvider } = load("store")
  const store = StoreProvider({ children: null }).props.value
  return { actions: store.actions, state: () => store.checkpoint().state }
}

const throwsWith = (fn, pattern) => assert.throws(fn, (error) => error instanceof Error && pattern.test(error.message))

test("posts: drafts by the signed-in member, whitelisted edits, slug rules, and honest publishing", () => {
  const { actions, state } = createStore()
  const author = state().session.memberId
  const post = actions.createPost({
    title: " New post ", excerpt: "Short.", body: "<p>Body</p>", tags: ["Guides"], slug: "new-post",
    status: "published", authorId: "someone-else", publishedAt: "2026-01-01T00:00:00.000Z",
  })
  assert.equal(post.status, "draft")
  assert.equal(post.authorId, author)
  assert.equal(post.publishedAt, undefined)
  assert.equal(post.title, "New post")

  const untitled = actions.createPost({ title: "عنوان", excerpt: "Short.", body: "<p>Body</p>", tags: [], slug: "" })
  assert.match(untitled.slug, /^post-[a-z0-9-]+$/)

  throwsWith(() => actions.createPost({ title: "Other", excerpt: "Short.", body: "", tags: [], slug: "new-post" }), /already uses this address/)
  throwsWith(() => actions.updatePost(post.id, { slug: "Bad Slug" }), /lowercase letters/)
  actions.updatePost(post.id, { title: "Renamed", status: "published", authorId: "someone-else" })
  assert.equal(state().posts.find((row) => row.id === post.id).status, "draft")
  assert.equal(state().posts.find((row) => row.id === post.id).authorId, author)

  throwsWith(() => actions.publishPost(post.id, "2020-01-01T09:00:00.000Z"), /future/)
  const published = actions.publishPost(post.id)
  const first = published.publishedAt
  assert.ok(first)
  assert.equal(actions.publishPost(post.id, undefined, { title: "Edited live" }).publishedAt, first)
  throwsWith(() => actions.publishPost(post.id, "2099-01-01T09:00:00.000Z"), /Unpublish this post/)
})

test("hiring: stages, jobs, managers, statuses and one application per email per job", () => {
  const { actions, state } = createStore()
  const candidate = state().candidates[0]
  throwsWith(() => actions.moveCandidate(candidate.id, "bogus"), /hiring stage/)
  assert.equal(state().candidates[0].stage, candidate.stage)
  throwsWith(() => actions.createCandidate({ ...candidate, jobId: "job-missing" }), /job that exists/)
  throwsWith(() => actions.createCandidate({ ...candidate, email: candidate.email.toUpperCase() }), /already applied/)
  const other = state().candidates.find((row) => row.jobId === candidate.jobId && row.id !== candidate.id)
  throwsWith(() => actions.updateCandidate(other.id, { email: candidate.email }), /already applied/)
  const job = state().jobs[0]
  throwsWith(() => actions.updateJob(job.id, { status: "archived" }), /draft, open or closed/)
  throwsWith(() => actions.updateJob(job.id, { hiringManagerId: "user-missing" }), /hiring manager/)
  assert.equal(actions.updateJob(job.id, { status: "closed" }).status, "closed")
})

test("feed: kinds, trimmed words with caps, whitelisted edits, listed emojis and reactions that keep their place", () => {
  const { actions, state } = createStore()
  throwsWith(() => actions.createFeedEntry({ title: "Hi", body: "There", kind: "secret" }), /kind of post/)
  throwsWith(() => actions.createFeedEntry({ title: "   ", body: "There", kind: "update" }), /headline/)
  throwsWith(() => actions.createFeedEntry({ title: "Hi", body: "x".repeat(2001), kind: "update" }), /2000/)
  throwsWith(() => actions.createFeedEntry({ title: "Hi", body: "There", kind: "update", to: "https://example.com" }), /inside the workspace/)
  const entry = actions.createFeedEntry({ title: " Hi ", body: " There ", kind: "update" })
  assert.equal(entry.title, "Hi")

  actions.updateFeedEntry(entry.id, { title: "Edited", authorId: "someone-else", comments: [], at: "2000-01-01T00:00:00.000Z" })
  const edited = state().feed.find((row) => row.id === entry.id)
  assert.equal(edited.title, "Edited")
  assert.equal(edited.authorId, entry.authorId)
  assert.equal(edited.at, entry.at)

  throwsWith(() => actions.commentOnFeed(entry.id, "   "), /comment first/)
  throwsWith(() => actions.reactToFeed(entry.id, "💣"), /listed emojis/)
  actions.reactToFeed(entry.id, "👍")
  actions.reactToFeed(entry.id, "🎉")
  actions.reactToFeed(entry.id, "👀")
  const order = () => state().feed.find((row) => row.id === entry.id).reactions.map((reaction) => reaction.emoji)
  assert.deepEqual(order(), ["👍", "🎉", "👀"])
  actions.reactToFeed(entry.id, "🎉")
  actions.reactToFeed(entry.id, "🎉")
  assert.deepEqual(order(), ["👍", "🎉", "👀"])
})

test("settings, contacts and plans keep the workspace consistent, in the reader's language", () => {
  const { actions, state } = createStore()
  const address = state().settings.address
  actions.updateSettings({ address: { city: "Bangor" } })
  assert.deepEqual(state().settings.address, { ...address, city: "Bangor" })
  throwsWith(() => actions.updateSettings({ name: "  " }), /workspace name/)
  throwsWith(() => actions.updateSettings({ email: "nope" }), /valid email/)

  const owner = state().session.memberId
  const row = { name: "Ada", email: "", title: "", ownerId: owner, status: "active", tags: [], notes: "" }
  throwsWith(() => actions.importContacts([row]), /Row 1 needs a valid email/)
  throwsWith(() => actions.importContacts([{ ...row, email: "a@b.example", name: " " }]), /Row 1 needs a name/)
  throwsWith(() => actions.importContacts([{ ...row, email: "a@b.example", ownerId: "user-missing" }]), /contact owner/)
  throwsWith(() => actions.importContacts(Array.from({ length: 5001 }, (_, i) => ({ ...row, email: `p${i}@b.example` }))), /5,000/)
  assert.equal(actions.importContacts([{ ...row, email: "A@B.example" }])[0].email, "a@b.example")

  const current = state().plans.find((plan) => plan.id === state().workspacePlanId)
  const cramped = actions.createPlan({ ...current, id: undefined, name: "Cramped", storageGb: 0.000001 })
  throwsWith(() => actions.changePlan(cramped.id), /enough storage/)

  actions.setAppearance({ language: "es" })
  throwsWith(() => actions.reactToFeed(state().feed[0].id, "💣"), /Reacciona con uno de los emojis/)
  actions.setAppearance({ language: "ar" })
  throwsWith(() => actions.moveCandidate(state().candidates[0].id, "bogus"), /اختر مرحلة/)
})

test("checkout receipts continue the workspace's own numbering", () => {
  const { actions, state } = createStore()
  const plan = state().plans.find((row) => row.seats >= state().team.length)
  const year = new Date().toISOString().slice(2, 4)
  const highest = Math.max(0, ...state().billingHistory.map((row) => Number(row.id.match(new RegExp(`^LK-${year}-(\\d+)$`))?.[1] ?? 0)))
  actions.checkoutPlan(plan.id, "monthly")
  actions.checkoutPlan(plan.id, "yearly")
  assert.deepEqual(state().billingHistory.slice(0, 2).map((row) => row.id), [
    `LK-${year}-${String(highest + 2).padStart(2, "0")}`,
    `LK-${year}-${String(highest + 1).padStart(2, "0")}`,
  ])
})
