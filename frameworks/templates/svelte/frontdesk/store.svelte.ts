/* The Svelte side of Frontdesk's store (store.ts holds the state, the rules and every action).
   One mount owns one in-memory state. `useStore()` gives `{ state, actions }` plus the checkpoints
   Ask uses for its per-task Undo, exactly as React's StoreProvider does. */

import { getContext, setContext } from "svelte"

import { checkStoreWrite, currentAgentSource } from "./agent"
import { t, translate } from "./i18n"
import {
  can, createActions, initialState, sameRestoreScope,
  type Actions, type Appearance, type Apply, type State, type StoreCheckpoint, type StoreWrite,
} from "./store"

export * from "./store"

export type Store = {
  readonly state: State
  actions: Actions
  checkpoint(): StoreCheckpoint
  restore(checkpoint: StoreCheckpoint, expected?: StoreCheckpoint): void
  editedSince(checkpoint: StoreCheckpoint): boolean
  subscribeAskWrites(listener: (write: StoreWrite) => void): () => void
}

const storeKey = Symbol("frontdesk-store")

export function provideStore(language: Appearance["language"] | null = null): Store {
  // Writes replace state immutably. A raw signal keeps the seed objects as they are.
  const seeded = initialState()
  if (language) seeded.appearance = { ...seeded.appearance, language, dir: language === "ar" ? "rtl" : "ltr" }
  let latest: StoreCheckpoint = { state: seeded, edits: 0 }
  let state = $state.raw(latest.state)
  const listeners = new Set<(write: StoreWrite) => void>()
  const get = () => latest.state
  const apply: Apply = (action, update, permission) => {
    const before = latest
    const language = before.state.appearance.language
    if (permission && !can(before.state, permission)) throw new Error(t(language, "Your role does not have permission to make this change."))
    let origin: ReturnType<typeof checkStoreWrite>
    let next: State
    try {
      origin = checkStoreWrite(currentAgentSource(), action.type)
      next = update(before.state)
    } catch (error) {
      if (error instanceof Error) error.message = translate(language, error.message)
      throw error
    }
    if (next === before.state) return
    latest = { state: next, edits: before.edits + (origin.ask ? 0 : 1) }
    state = next
    if (origin.ask && action.type !== "period/set") {
      for (const listener of listeners) listener({ action, state: next, confirmation: origin.confirmation })
    }
  }
  const actions = createActions(apply, get)
  const editedSince = (checkpoint: StoreCheckpoint) => checkpoint.edits !== latest.edits
  return setContext<Store>(storeKey, {
    get state() { return state },
    actions,
    checkpoint: () => latest,
    editedSince,
    restore(checkpoint, expected = checkpoint) {
      if (editedSince(expected) || !sameRestoreScope(checkpoint.state, get())) {
        throw new Error(t(get().appearance.language, "The workspace changed after this task."))
      }
      apply({ type: "store/restore" }, (current) => ({
        ...checkpoint.state, appearance: current.appearance, session: current.session, lastMemberId: current.lastMemberId,
        workspace: current.workspace, viewAs: current.viewAs, period: current.period,
      }))
    },
    subscribeAskWrites(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  })
}

export function useStore(): Store {
  const store = getContext<Store>(storeKey)
  if (!store) throw new Error("useStore must be used inside <Frontdesk>.")
  return store
}
