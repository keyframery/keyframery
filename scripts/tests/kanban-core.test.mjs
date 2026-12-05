import assert from "node:assert/strict"
import fs from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"
import ts from "typescript"

const require = createRequire(import.meta.url)
const module = { exports: {} }
const file = new URL("../../src/components/core/kanban.ts", import.meta.url)
const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})
new Function("require", "module", "exports", outputText)(require, module, module.exports)

const { applyBoardCommand, capacityReason, cardLocations, insertionAt, kanban, kanbanItems,
  normalizeKanbanValue, proposeCardMove, visibleKanbanCards } = module.exports

function board() {
  return {
    columnOrder: ["ready", "review", "shipped"],
    columns: { ready: { id: "ready", title: "Ready" }, review: { id: "review", title: "Review", wipLimit: 2 }, shipped: { id: "shipped", title: "Shipped", wipLimit: 0 } },
    cards: { a: { id: "a", title: "Retry" }, b: { id: "b", title: "Receipts" }, c: { id: "c", title: "Invoices" }, d: { id: "d", title: "Shipping" } },
    cardOrder: { ready: ["a", "b"], review: ["c", "d"], shipped: [] },
  }
}

test("M01 moves use post-removal positions and preserve untouched identity", () => {
  const value = board()
  assert.equal(normalizeKanbanValue(value), value)
  assert.equal(cardLocations(value).get("d").index, 1)
  const move = proposeCardMove(value, ["a"], "ready", 1)
  const next = applyBoardCommand(value, { type: "move-cards", move })
  assert.deepEqual(next.cardOrder.ready, ["b", "a"])
  assert.equal(next.cardOrder.review, value.cardOrder.review)
  assert.deepEqual(value.cardOrder.ready, ["a", "b"])
  assert.equal(applyBoardCommand(value, { type: "move-cards", move: proposeCardMove(value, ["a"], "ready", 0) }), value)
  assert.match(proposeCardMove(value, ["a"], "ready", 2), /position/)
})

test("M02 column lifecycle, stable IDs, and empty removal", () => {
  const app = kanban({ defaultValue: board(), getId: () => "archive" })
  assert.throws(() => app.api.requestRemoveColumn("review"), /Move the cards out/)
  app.api.moveColumn("review", 0)
  assert.equal(app.get().value.columnOrder[0], "review")
  app.api.addColumn(" Archive ")
  app.api.renameColumn("archive", "Done")
  app.api.setCollapsed("archive", true)
  assert.deepEqual(app.get().collapsed, ["archive"])
  app.api.requestRemoveColumn("archive")
  assert.equal(app.get().value.columns.archive.title, "Done")
  assert.equal(app.api.confirmRemoval(), true)
  assert.equal(app.get().value.columns.archive, undefined)
  assert.deepEqual(app.get().collapsed, [])
})

test("M03 capacity is prospective, allows draining, and includes zero", () => {
  const value = board()
  assert.match(capacityReason(value, "review", 1, "hard"), /2 of 2/)
  assert.equal(capacityReason(value, "review", 0, "hard"), undefined)
  assert.equal(capacityReason(value, "review", 1, "warn"), undefined)
  assert.match(capacityReason(value, "shipped", 1, "hard"), /0 of 0/)
  const app = kanban({ defaultValue: value })
  assert.throws(() => app.api.moveCard("a", "review"), /capacity/)
  app.api.moveCard("c", "review", 1)
  app.api.moveCard("c", "ready")
  app.api.moveCard("a", "review")
  assert.deepEqual(app.get().value.cardOrder.review, ["d", "a"])
})

test("M04 title changes trim Unicode text and destructive requests stage a confirmation", () => {
  const app = kanban({ defaultValue: board(), getId: () => "new" })
  assert.throws(() => app.api.addCard("ready", "   "), /Enter a title/)
  app.api.addCard("ready", "  支払い ✨  ")
  assert.equal(app.get().value.cards.new.title, "支払い ✨")
  app.api.renameCard("new", "Retry")
  assert.throws(() => app.api.addCard("ready", "Duplicate ID"), /unique ID/)
  app.api.requestRemoveCard("new")
  assert.equal(app.get().value.cards.new.title, "Retry")
  app.api.closeRemoval()
  assert.equal(app.api.confirmRemoval(), false)
  app.api.requestRemoveCard("new")
  app.api.confirmRemoval()
  assert.equal(app.get().value.cards.new, undefined)
})

test("M05 mixed-origin batch preserves board order and rejects invalid members atomically", () => {
  const value = board()
  const move = proposeCardMove(value, ["d", "a"], "ready", 1)
  assert.deepEqual(move.cardIds, ["a", "d"])
  assert.deepEqual(applyBoardCommand(value, { type: "move-cards", move }).cardOrder.ready, ["b", "a", "d"])
  assert.match(proposeCardMove(value, ["a", "unknown"], "review"), /existing cards/)
  assert.match(proposeCardMove(value, ["a", "a"], "review"), /distinct/)
  assert.match(proposeCardMove(value, ["a"], "unknown"), /destination/)
  const app = kanban({ defaultValue: value, canApply: command => command.type === "move-cards" && command.move.cardIds.includes("d") ? "Shipping is locked." : true })
  assert.throws(() => app.api.moveCards(["d", "a"], "ready"), /Shipping is locked/)
  assert.equal(app.get().value, value)
})

test("M08 cancellation and controlled handoff retain authoritative identity", () => {
  const value = board()
  const calls = []
  const app = kanban({ value, onValueChange(next, details) { calls.push({ next, details }); details.cancel() } })
  assert.throws(() => app.api.moveCard("d", "ready"), /canceled/)
  assert.equal(app.get().value, value)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].details.reason, "imperative")
  assert.ok(calls[0].details.operationId)
  assert.deepEqual(calls[0].details.command.move.to, { columnId: "ready", index: 2 })
  app.setOptions({ value: calls[0].next, readOnly: true })
  assert.equal(app.get().value, calls[0].next)
  assert.throws(() => app.api.addColumn("Blocked"), /edited/)
  assert.equal(app.api.setCollapsed("ready", true), true)
})

test("M09 midpoint lookup handles uneven, distant and empty rows", () => {
  const ends = [0, 10, 50, 70]
  assert.deepEqual([-1, 4, 5, 29, 30, 59, 60, 500].map(offset => insertionAt(offset, ends)), [0, 0, 1, 1, 2, 2, 3, 3])
  assert.equal(insertionAt(50, [0]), 0)
  assert.equal(insertionAt(3554, Array.from({ length: 501 }, (_, i) => i * 35)), 102)
})

test("M10 discovery is ordered and normalized input excludes duplicate or missing references", () => {
  const value = board()
  value.columnOrder.push("ready", "missing")
  value.cardOrder.review.push("a", "unknown")
  const normalized = normalizeKanbanValue(value)
  assert.deepEqual(normalized.columnOrder, ["ready", "review", "shipped"])
  assert.deepEqual(normalized.cardOrder.review, ["c", "d"])
  assert.deepEqual(kanbanItems(normalized).map(i => i.value), ["ready", "a", "b", "review", "c", "d", "shipped"])
  assert.equal(kanbanItems(normalized), kanbanItems(normalized))
})

test("M11 projected order follows the board, and append uses full capacity and ordering", () => {
  const value = board()
  const app = kanban({ defaultValue: value, visibleCardIds: ["d", "c", "b"], wipMode: "warn" })
  assert.deepEqual(visibleKanbanCards(app.get(), "review"), ["c", "d"])
  assert.throws(() => app.api.moveCard("d", "review", 0), /Clear filters/)
  app.api.moveCard("b", "review")
  assert.deepEqual(app.get().value.cardOrder.review, ["c", "d", "b"])
})

test("M09 the server and first client paint have the same bounded starting window", () => {
  const value = board()
  value.cardOrder.ready = Array.from({ length: 500 }, (_, index) => `ready-${index}`)
  value.cards = Object.fromEntries([
    ...value.cardOrder.ready.map(id => [id, { id, title: id }]),
    ...["c", "d"].map(id => [id, value.cards[id]]),
  ])
  const options = { defaultValue: value, windowing: { estimatedCardHeight: 80, overscan: 4 } }
  const first = kanban(options).get().windows.ready
  const second = kanban(options).get().windows.ready
  assert.deepEqual(first, second)
  assert.equal(first.items.length, 9)
  assert.equal(first.size, 40_000)
  assert.equal(first.items[8].start, 640)
  assert.equal(kanbanItems(value).length, 505)
})

const key = (name) => ({ key: name, altKey: false, metaKey: false, ctrlKey: false, shiftKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true } })
const look = (app, slot, value) => {
  const part = app.part(slot, { value })
  const definition = part.owner.slots[slot]
  return { attrs: definition.attrs?.(app.get(), part) ?? {}, state: definition.state?.(app.get(), part) }
}

test("P01 counts project live while a card is aimed, in both columns", () => {
  const { kanbanProjection } = module.exports
  const app = kanban({ defaultValue: board(), wipMode: "warn" })
  app.api.keyCard(key(" "), "a")
  assert.equal(app.get().drag.target.columnId, "ready")
  assert.equal(look(app, "column-count", "ready").state.text, "2", "picking up leaves the count alone")
  app.api.keyCard(key("ArrowRight"), "a")
  assert.deepEqual(app.get().drag.target, { columnId: "review", index: 0, blocked: undefined })
  const target = kanbanProjection(app.get(), "review")
  assert.equal(target.projected, 3)
  assert.equal(target.over, true)
  assert.equal(look(app, "column-count", "review").state.text, "3 / 2")
  assert.equal(look(app, "column-count", "review").attrs["data-wip"], "over")
  assert.equal(look(app, "column-count", "review").attrs["data-projected"], "up")
  assert.equal(look(app, "column-count", "ready").state.text, "1")
  assert.equal(look(app, "column-count", "ready").attrs["data-projected"], "down")
  assert.equal(look(app, "column-reason", "review").state.text, "Over limit · allows 2")
  assert.equal(look(app, "column", "review").attrs["data-drop-over"], "")
  assert.match(app.get().message, /Review, position 1 of 3\. Review will be over its limit, 3 of 2\./)
  app.api.keyCard(key("Escape"), "a")
  assert.equal(app.get().drag, null)
  assert.equal(look(app, "column-count", "review").state.text, "2 / 2")
  assert.equal(look(app, "column-count", "review").attrs["data-wip"], "full", "full stays a neutral state")
  assert.equal(look(app, "column-reason", "review").attrs["data-open"], undefined)
})

test("P02 hard limits say why the drop is blocked, where it is aimed", () => {
  const app = kanban({ defaultValue: board() })
  app.api.keyCard(key(" "), "a")
  app.api.keyCard(key("ArrowRight"), "a")
  assert.match(app.get().drag.target.blocked, /capacity/)
  assert.equal(look(app, "column", "review").attrs["data-drop-state"], "blocked")
  assert.equal(look(app, "column-reason", "review").state.text, "Over limit · allows 2")
  assert.equal(look(app, "column-reason", "review").attrs["data-tone"], "blocked")
  assert.equal(app.get().message, "Review is full, 2 of 2. Drop blocked.")
  assert.equal(look(app, "list", "review").attrs["data-drop-open"], undefined, "a blocked column makes no room")
  assert.equal(look(app, "card", "c").attrs["data-drop-after"], undefined)
  app.api.keyCard(key("ArrowRight"), "a")
  assert.match(app.get().message, /Shipped is full, 0 of 0/)
})

test("P03 the aimed slot opens for keyboard moves and stays shut at home", () => {
  const value = board()
  value.columns.review.wipLimit = 4
  const app = kanban({ defaultValue: value })
  app.api.keyCard(key(" "), "a")
  assert.equal(look(app, "card", "a").attrs["data-dragging"], "keyboard")
  assert.equal(look(app, "list", "ready").attrs["data-drop-open"], undefined, "no gap where the card already is")
  assert.equal(look(app, "card", "b").attrs["data-drop-after"], undefined)
  app.api.keyCard(key("ArrowRight"), "a")
  assert.equal(look(app, "list", "review").attrs["data-drop-open"], "")
  assert.equal(look(app, "card", "c").attrs["data-drop-before"], "")
  assert.equal(look(app, "card", "c").attrs["data-drop-after"], "")
  app.api.keyCard(key("ArrowDown"), "a")
  assert.equal(look(app, "card", "c").attrs["data-drop-after"], undefined)
  assert.equal(look(app, "card", "d").attrs["data-drop-before"], "")
  assert.equal(look(app, "card", "d").attrs["data-drop-after"], "")
  app.api.keyCard(key("End"), "a")
  assert.equal(look(app, "list", "review").attrs["data-drop-end"], "")
  assert.equal(look(app, "card", "d").attrs["data-drop-after"], undefined)
  app.api.keyCard(key("Enter"), "a")
  assert.deepEqual(app.get().value.cardOrder.review, ["c", "d", "a"])
  assert.equal(app.get().message, "Moved Retry to Review, position 3. Review has 3 of 4.")
})

test("P04 card faces route mouse, pen and touch presses to drag while controls keep their own presses", () => {
  const app = kanban({ defaultValue: board() })
  const part = app.part("card", { value: "a" })
  const pointerdown = part.owner.slots.card.on.pointerdown
  const calls = []
  const api = { pointerDown: (...args) => calls.push(args) }
  const target = (blocked) => ({ closest: (selector) => blocked && selector.includes(blocked) ? {} : null })
  pointerdown({ pointerType: "mouse", target: target() }, { api, key: "a" })
  pointerdown({ pointerType: "pen", target: target() }, { api, key: "a" })
  pointerdown({ pointerType: "touch", target: target() }, { api, key: "a" })
  pointerdown({ pointerType: "mouse", target: target("kanban-card-handle") }, { api, key: "a" })
  pointerdown({ pointerType: "mouse", target: target("kanban-actions") }, { api, key: "a" })
  pointerdown({ pointerType: "mouse", target: target("input") }, { api, key: "a" })
  assert.deepEqual(calls.map(([event, id, kind]) => [event.pointerType, id, kind]), [["mouse", "a", "card"], ["pen", "a", "card"], ["touch", "a", "card"]])
})

test("P05 host vetoes keep their own reason even when the destination is over its advisory limit", () => {
  const app = kanban({
    defaultValue: board(), wipMode: "warn",
    canApply: (command) => command.type === "move-cards" ? "Review is closed for the day." : true,
  })
  app.api.keyCard(key(" "), "a")
  app.api.keyCard(key("ArrowRight"), "a")
  assert.equal(look(app, "column-count", "review").state.text, "3 / 2")
  assert.equal(look(app, "column-reason", "review").state.text, "Review is closed for the day.")
  assert.equal(app.get().message, "Review is closed for the day.")
})

test("P06 column limits validate, use the value callback and leave existing cards in place", () => {
  const changes = []
  const app = kanban({ defaultValue: board(), onValueChange: (_, details) => changes.push(details) })
  assert.throws(() => app.api.setColumnLimit("review", -1), /non-negative/)
  assert.throws(() => app.api.setColumnLimit("review", 1.5), /whole number/)
  assert.equal(app.api.setColumnLimit("review", 1), true)
  assert.equal(app.get().value.columns.review.wipLimit, 1)
  assert.deepEqual(app.get().value.cardOrder.review, ["c", "d"])
  assert.equal(changes[0].reason, "set-column-limit")
  assert.throws(() => app.api.moveCard("a", "review"), /capacity/)
  assert.equal(app.api.setColumnLimit("review", undefined), true)
  assert.equal(app.api.moveCard("a", "review"), true)
})

test("P07 repeated quick-add keeps its placement and clears validation after success", () => {
  let next = 0
  const app = kanban({ defaultValue: board(), getId: () => `new-${++next}` })
  app.api.edit("card", "ready", undefined, "top")
  assert.equal(app.api.submitEditor("", undefined, true), false)
  assert.equal(app.get().editor.error, "Enter a title.")
  assert.equal(app.api.submitEditor("New status check", undefined, true), true)
  assert.equal(app.get().editor.placement, "top")
  assert.equal(app.get().editor.error, undefined)
  assert.equal(app.api.submitEditor("Verify the receipt", undefined, true), true)
  assert.deepEqual(app.get().value.cardOrder.ready, ["a", "b", "new-1", "new-2"])
  app.api.closeEditor()
  assert.equal(app.get().editor, null)
})

test("P08 a same-column move shifts only the cards it passes", () => {
  const value = board()
  value.cardOrder.ready = ["a", "b", "c"]
  value.cardOrder.review = ["d"]
  const app = kanban({ defaultValue: value })
  app.api.keyCard(key(" "), "a")
  app.api.keyCard(key("ArrowDown"), "a")
  assert.equal(look(app, "list", "ready").attrs["data-drop-within"], "")
  assert.equal(look(app, "card", "b").attrs["data-drop-shift"], "back")
  assert.equal(look(app, "card", "c").attrs["data-drop-before"], "")
  assert.equal(look(app, "card", "c").attrs["data-drop-shift"], undefined)
  app.api.keyCard(key(" "), "a")
  assert.deepEqual(app.get().value.cardOrder.ready, ["b", "a", "c"])
})
