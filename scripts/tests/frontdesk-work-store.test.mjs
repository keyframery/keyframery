import assert from "node:assert/strict"
import fs from "node:fs"
import Module, { createRequire } from "node:module"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

/* Frontdesk's work apps (files, tasks, projects) against the real store: the provider renders once on the
   server, and the test drives its actions and reads the state they leave behind. */
const root = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const require = createRequire(import.meta.url)
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")

const load = Module._load
Module._load = function (name, parent, isMain) {
  if (name === "@/components/ui/toast") return { createToaster: () => ({ success() {}, error() {} }) }
  if (name === "./agent" && parent?.filename.startsWith(root)) return { currentAgentSource: () => "programmatic", checkStoreWrite: () => ({ ask: false }) }
  return load.call(this, name, parent, isMain)
}
for (const extension of [".ts", ".tsx"]) {
  Module._extensions[extension] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }, fileName: filename,
    })
    module._compile(outputText, filename)
  }
}
const storeModule = require(path.join(root, "store.tsx"))
const { StoreProvider, useStore, FILE_SIZE_LIMIT, ATTACHMENT_SIZE_LIMIT, storageQuota, storageUsed } = storeModule

const revoked = []
URL.revokeObjectURL = (url) => { revoked.push(url) }

function freshStore() {
  let store
  function Probe() { store = useStore(); return null }
  renderToStaticMarkup(React.createElement(StoreProvider, null, React.createElement(Probe)))
  return { actions: store.actions, state: () => store.checkpoint().state }
}

test("moving a file or folder takes the destination's project, down through every child", () => {
  const { actions, state } = freshStore()
  const [first, second] = state().folders.filter((folder) => !folder.parentId)
  assert.notEqual(first.projectId, second.projectId)
  const file = state().files.find((row) => row.folderId === first.id)
  actions.moveFile(file.id, second.id)
  assert.equal(state().files.find((row) => row.id === file.id).projectId, second.projectId)
  actions.moveFile(file.id, undefined)
  const atRoot = state().files.find((row) => row.id === file.id)
  assert.equal(atRoot.folderId, undefined)
  assert.equal(atRoot.projectId, undefined)

  const child = state().folders.find((folder) => folder.parentId === first.id)
  assert.ok(child, "the seed has a nested folder")
  const nested = { name: "nested.txt", type: "text/plain", size: 4, folderId: child.id, url: "data:text/plain,test" }
  const inner = actions.uploadFile(nested)
  assert.equal(inner.projectId, first.projectId)
  actions.moveFolder(first.id, second.id)
  const after = state()
  assert.equal(after.folders.find((row) => row.id === first.id).projectId, second.projectId)
  assert.equal(after.folders.find((row) => row.id === child.id).projectId, second.projectId)
  assert.equal(after.files.find((row) => row.id === inner.id).projectId, second.projectId)
  assert.ok(after.files.filter((row) => row.folderId === first.id).every((row) => row.projectId === second.projectId))
  actions.moveFolder(first.id, undefined)
  assert.equal(state().folders.find((row) => row.id === child.id).projectId, undefined)
  assert.throws(() => actions.moveFolder(first.id, child.id), /into itself/)
})

test("completing and reopening a task uses its board's own stages", () => {
  const { actions, state } = freshStore()
  const task = state().tasks.find((row) => row.status !== "done")
  actions.setTaskCompleted(task.id, true)
  assert.equal(state().tasks.find((row) => row.id === task.id).status, "done")
  assert.ok(state().tasks.find((row) => row.id === task.id).completedAt)
  actions.setTaskCompleted(task.id, false)
  assert.equal(state().tasks.find((row) => row.id === task.id).status, "backlog")
  assert.equal(state().tasks.find((row) => row.id === task.id).completedAt, undefined)

  const columns = [{ id: "todo", title: "Queue", color: "" }, { id: "review", title: "Shipped", color: "" }]
  const board = actions.createBoard({ title: "Custom", columns, createdAt: "2026-12-06T00:00:00.000Z" })
  const custom = actions.createTask({ ...task, id: undefined, boardId: board.id, status: "todo", attachments: [] })
  actions.setTaskCompleted(custom.id, true)
  assert.equal(state().tasks.find((row) => row.id === custom.id).status, "review", "the last column counts as finished when no column is done")
  actions.setTaskCompleted(custom.id, false)
  assert.equal(state().tasks.find((row) => row.id === custom.id).status, "todo")

  const single = actions.createBoard({ title: "One stage", columns: [{ id: "todo", title: "Only", color: "" }], createdAt: "2026-12-06T00:00:00.000Z" })
  const lonely = actions.createTask({ ...task, id: undefined, boardId: single.id, status: "todo", attachments: [] })
  assert.throws(() => actions.setTaskCompleted(lonely.id, true), /finished stage and an open stage/)
})

test("a project's board and folder are renamed with it, removed with it, and block deletion while in use", () => {
  const { actions, state } = freshStore()
  const draft = { ...state().projects[0], id: "project-review", name: "Pilot clinic" }
  actions.createProject(draft)
  const board = state().boards.find((row) => row.projectId === draft.id)
  const folder = state().folders.find((row) => row.projectId === draft.id && !row.parentId)
  actions.updateProject(draft.id, { name: "Pilot clinic north" })
  assert.equal(state().boards.find((row) => row.id === board.id).title, "Pilot clinic north")
  assert.equal(state().folders.find((row) => row.id === folder.id).name, "Pilot clinic north")

  const task = actions.createTask({ ...state().tasks[0], id: undefined, boardId: board.id, projectId: draft.id, attachments: [] })
  assert.throws(() => actions.deleteProject(draft.id), /tasks before deleting/)
  actions.deleteTask(task.id)
  const file = actions.uploadFile({ name: "plan.txt", type: "text/plain", size: 10, folderId: folder.id, url: "data:text/plain,plan" })
  assert.throws(() => actions.deleteProject(draft.id), /folder before deleting/)
  actions.deleteFile(file.id)
  actions.deleteProject(draft.id)
  const after = state()
  assert.ok(!after.projects.some((row) => row.id === draft.id))
  assert.ok(!after.boards.some((row) => row.id === board.id), "the empty board goes with the project")
  assert.ok(!after.folders.some((row) => row.id === folder.id), "the empty folder goes with the project")
})

test("uploads and attachments respect the size limit, the quota and local URLs, and free their blobs", () => {
  const { actions, state } = freshStore()
  const base = { type: "text/plain", folderId: undefined }
  assert.throws(() => actions.uploadFile({ ...base, name: "big.bin", size: FILE_SIZE_LIMIT + 1, url: "blob:big" }), /larger than 25 MB/)
  assert.throws(() => actions.uploadFile({ ...base, name: "remote.txt", size: 10, url: "https://example.com/x" }), /uploaded from this browser/)
  assert.throws(() => actions.uploadFile({ ...base, name: "script.txt", size: 10, url: "javascript:alert(1)" }), /uploaded from this browser/)

  /* The quota is the plan's storage: move to a plan with about 60 MB free so a few uploads fill it. */
  const current = state().plans.find((plan) => plan.id === state().workspacePlanId)
  const snug = actions.createPlan({ ...current, id: undefined, name: "Snug", storageGb: (storageUsed(state()) + 60_000_000) / 1e9 })
  actions.changePlan(snug.id)
  const room = storageQuota(state()) - storageUsed(state())
  const fills = Math.ceil(room / FILE_SIZE_LIMIT)
  let filled = 0
  for (let index = 0; index < fills - 1; index++) {
    actions.uploadFile({ ...base, name: `fill-${index}.bin`, size: FILE_SIZE_LIMIT, url: `blob:fill-${index}` })
    filled += FILE_SIZE_LIMIT
  }
  assert.throws(() => actions.uploadFile({ ...base, name: "over.bin", size: room - filled + 1, url: "blob:over" }), /not enough workspace storage/)

  const task = state().tasks[0]
  const attachment = (id, size, url) => ({ id, name: `${id}.txt`, type: "text/plain", size, url })
  assert.throws(() => actions.updateTask(task.id, { attachments: [attachment("huge", ATTACHMENT_SIZE_LIMIT + 1, "blob:huge")] }), /larger than 10 MB/)
  assert.throws(() => actions.updateTask(task.id, { attachments: [attachment("ext", 5, "https://example.com/a")] }), /uploaded from this browser/)
  actions.uploadFile({ ...base, name: "last.bin", size: room - filled - 3, url: "blob:last" })
  assert.throws(() => actions.updateTask(task.id, { attachments: [attachment("full", 5, "blob:full")] }), /not enough workspace storage/)
  actions.deleteFile(state().files.find((row) => row.url === "blob:last").id)

  actions.updateTask(task.id, { attachments: [attachment("note", 5, "blob:note")] })
  actions.removeTaskAttachment(task.id, "note")
  assert.ok(!revoked.includes("blob:note"), "a removed attachment keeps its blob so Undo can restore it")
  const stored = state().files.find((row) => row.url === "blob:fill-0")
  actions.deleteFile(stored.id)
  assert.ok(!revoked.includes("blob:fill-0"), "a deleted file keeps its blob so Undo can restore it")
  actions.updateTask(task.id, { attachments: [attachment("kept", 5, "blob:kept")] })
  actions.deleteTask(task.id)
  assert.ok(!revoked.includes("blob:kept"), "a deleted task keeps its attachments' blobs so Undo can restore them")
})
