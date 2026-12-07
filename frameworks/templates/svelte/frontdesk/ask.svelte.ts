/* Ask: the chat session behind the widget. It sends the request to `endpoint`, runs the model's tool calls
   through the agent bridge (snapshot, query, act), records what changed, and keeps one Undo per task.
   Mirrors React's ask.tsx: the same task, transport, redaction, change lines and undo rules. */
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai"
import { getContext, onDestroy, onMount, setContext, untrack } from "svelte"

import { getAgent, isAskAgentChange, isFrontdeskRef, pointer, runAskPointerTask, runAskSteps, type AskPermission } from "./agent"
import { frontdeskMotion } from "./appearance-effects.svelte"
import { type AskAccess, unavailableMessage } from "./ask-access"
import { createAskAccess } from "./ask-access.svelte"
import { AskChat } from "./ask-chat.svelte"
import { askConfig, type AskPermissionMode, type AskSuggestion } from "./ask-config"
import { ASK_MAX_MESSAGE_LENGTH, isAskRefusal, type AskMetadata } from "./ask-contract"
import { compactObservation } from "./ask-observation"
import { translate, useT } from "./i18n"
import { useRouter } from "./router.svelte"
import { sameRestoreScope, toaster, useStore, type StoreCheckpoint, type StoreWrite } from "./store.svelte"

const { modes, suggestions } = askConfig
const defaultMode = modes.includes(askConfig.defaultMode) ? askConfig.defaultMode : modes[0]
const permissionStorage = askConfig.rememberMode ? "localStorage" : "sessionStorage"

type Notice = { message: string; fallback?: boolean; detail?: unknown }

type Message = UIMessage<AskMetadata>
export type Turn = {
  id: string
  request: string
  changes: string[]
  answer?: string
  refused?: boolean
  undoLabel?: string
  undone?: boolean
}
type Task = {
  id: string
  controller: AbortController
  writes: string[]
  context: string
  permission: AskPermission
  answer?: string
  ended?: boolean
}
type Undo = { id: string; before: StoreCheckpoint; after: StoreCheckpoint; editedDuring: boolean; toastIds: string[] }

export type Ask = {
  readonly enabled: boolean
  readonly open: boolean
  show(): void
  close(): void
  readonly draftSuggestion?: string
  readonly working: boolean
  readonly unread: boolean
  readonly permissionMode: AskPermissionMode
  setPermissionMode(mode: AskPermissionMode): void
  readonly canSend: boolean
  /** React's `footer`: the tries left today, once three or fewer. */
  readonly remainingTries?: number
  readonly turns: readonly Turn[]
  suggestions: readonly AskSuggestion[]
  send(text: string): void
  stop(): void
  takeOver(): void
  undo(id: string): void
  readonly fallbackAction?: { label: string; run(): void }
  readonly notice?: string
  /** React's `accessControls`: the verification challenge to show above the composer. */
  readonly challenge?: AskAccess["challenge"]
  readonly undoWarning?: { confirm(): void; cancel(): void }
}

const askKey = Symbol("frontdesk-ask")
const permissionKey = "keyframery:frontdesk:ask-before-changes"
export function useAsk(): Ask {
  const context = getContext<Ask>(askKey)
  if (!context) throw new Error("Ask must be used inside Frontdesk.")
  return context
}

const email = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
const card = /\b(?:\d[ -]?){13,19}\b/g
function redact(text: string) {
  return text.replace(email, "[email]").replace(card, "[card number]")
}

function toolData(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (key, item) => key === "source" ? undefined :
    typeof item === "string" ? redact(item).slice(0, 2500) : item))
}

function compactHistory(messages: Message[]) {
  return messages.slice(-8).map((message, index, entries) => message.role === "assistant" && index < entries.length - 1
    ? { ...message, parts: message.parts.filter((part) => part.type === "text") }
    : message)
}

function answerOf(message?: Message) {
  return message?.role === "assistant"
    ? message.parts.map((part) => part.type === "text" ? part.text : "").join("").trim()
    : ""
}

function changeLine({ action, state, confirmation }: StoreWrite) {
  if (action.type === "appearance/set") return "Updated appearance"
  if (action.type === "notifications/read") {
    return state.notifications.every(({ read }) => read) ? "Marked all notifications as read" : "Marked a notification as read"
  }
  return confirmation ?? "Saved changes"
}

function reversible(type: string) {
  return !type.startsWith("session/") && !["appearance/set", "workspace/switch", "view-as/set", "period/set"].includes(type)
}

/** React's AskProvider + AskSession: one session per Frontdesk mount. */
export function provideAsk(endpoint: () => string | null): Ask {
  const t = useT()
  const store = useStore()
  const { checkpoint, restore, editedSince, subscribeAskWrites } = store
  const router = useRouter()
  let requestedOpen = $state(false)
  const access = createAskAccess(endpoint, () => requestedOpen)
  const enabled = $derived(access.enabled)
  const open = $derived(enabled && requestedOpen)
  const setOpen = (next: boolean) => { requestedOpen = next }

  let pending = $state<string>()
  let working = $state(false)
  let unread = $state(false)
  $effect(() => { if (open) unread = false })
  let permissionMode = $state<AskPermissionMode>(defaultMode)
  let turns = $state.raw<Turn[]>([])
  let notice = $state.raw<Notice>()
  let undoWarning = $state<string>()
  let active = $state.raw<Task | null>(null)
  let undoable = $state.raw<Undo | null>(null)
  const observations = new Map<string, string>()
  const deepLink = $derived(router.query.get("ask"))
  const draftSuggestion = $derived(suggestions.find(({ id }) => id === deepLink)?.text)

  onMount(() => {
    try {
      const saved = window[permissionStorage].getItem(permissionKey)
      const mode = modes.find((entry) => entry === saved)
      if (mode) permissionMode = mode
    } catch { /* Storage may be unavailable. */ }
  })

  function setPermissionMode(mode: AskPermissionMode) {
    if (active || !modes.includes(mode)) return
    permissionMode = mode
    try { window[permissionStorage].setItem(permissionKey, mode) } catch { /* Use the in-memory setting. */ }
  }

  $effect(() => {
    if (enabled && (deepLink === "1" || draftSuggestion)) untrack(() => setOpen(true))
  })

  $effect(() => {
    if (!enabled) return
    return getAgent()?.subscribe((change) => {
      if (!isFrontdeskRef(change.ref) || active || change.source === "agent" || !change.label || change.value === "[redacted]") return
      const value = change.value
      if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") return
      const key = `${change.label} ${change.key}`
      observations.delete(key)
      observations.set(key, redact(`${key}: ${String(value)}`).slice(0, 100))
      if (observations.size > 8) observations.delete(observations.keys().next().value!)
    })
  })

  const transport = new DefaultChatTransport<Message>({
    prepareSendMessagesRequest({ messages, api }) {
      return { api: endpoint() ?? api, body: { template: "frontdesk", messages: compactHistory(messages), context: active?.context } }
    },
  })

  const chat = new AskChat<Message>({
    transport,
    sendAutomaticallyWhen: (state) => !!active && !active.ended &&
      !active.controller.signal.aborted && lastAssistantMessageIsCompleteWithToolCalls(state),
    onError(error) {
      if (active?.controller.signal.aborted) return
      let detail: { code?: string; reason?: string } | undefined
      try { detail = JSON.parse(error.message) ?? undefined } catch { /* The model can fail while streaming. */ }
      const described = access.describeError?.(detail)
      const message = described ?? (detail?.code === "limit"
        ? t("Ask reached this task’s limit. Changes so far are kept.")
        : t(unavailableMessage))
      notice = { message, detail, fallback: !described || detail?.code === "limit" }
      if (active) active.answer = ""
    },
    onFinish({ message, isError, isAbort }) {
      if (!active || isError || isAbort) return
      const answer = answerOf(message)
      if (answer) active.answer = answer
    },
    async onToolCall({ toolCall }) {
      const task = active
      const bridge = getAgent()
      if (!task || !bridge) return
      const { signal } = task.controller
      const { toolName, input, toolCallId } = toolCall
      if (toolName !== "snapshot" && toolName !== "query" && toolName !== "act") return
      let result: unknown = { error: "The person stopped this task." }
      if (!signal.aborted && !task.ended) {
        try {
          if (toolName === "snapshot") result = compactObservation(bridge.snapshot())
          if (toolName === "query") {
            const matches = await bridge.query({ ...(input as Parameters<typeof bridge.query>[0]), closed: false })
            result = Array.isArray(matches) ? compactObservation(matches, true) : matches
          }
          if (toolName === "act") {
            const outcome = await runAskSteps(bridge, input as Parameters<typeof bridge.act>[0], signal, task.permission)
            const observed = new Map([...outcome.appeared, ...outcome.open ?? []].map((entry) => [entry.ref, entry]))
            for (const entry of bridge.snapshot()) {
              if (observed.has(entry.ref) || entry.component === "data-table") observed.set(entry.ref, entry)
            }
            result = {
              ok: outcome.ok,
              error: outcome.error,
              appeared: compactObservation([...observed.values()]),
              steps: outcome.steps.map(({ step, ref, result, changes }) => ({
                step, ref, result,
                changes: changes?.filter(({ value }) => ["string", "number", "boolean"].includes(typeof value)),
              })),
            }
            if (outcome.error?.message.includes("The person said no")) {
              task.ended = true
              task.answer = "You declined the change."
            }
          }
        } catch {
          result = { error: "The page could not complete that step." }
        }
      }
      // The chat runs onToolCall inside its stream job. The output is queued without waiting on that job.
      void chat.addToolOutput({ tool: toolName, toolCallId, output: toolData(result) } as Parameters<typeof chat.addToolOutput>[0])
    },
  })

  onDestroy(() => {
    active?.controller.abort()
    void chat.stop()
  })

  function updateTurn(id: string, update: (turn: Turn) => Turn) {
    turns = turns.map((turn) => turn.id === id ? update(turn) : turn)
  }

  async function runTask(request: string, work: (task: Task) => Promise<void>) {
    if (active) return
    const before = checkpoint()
    const nav = getAgent()?.snapshot().filter(({ ref, label, component, section, offPage }) =>
      isFrontdeskRef(ref) && !offPage && !section && (component === "sidebar" || component === "button" && /^(?:Toggle the sidebar|Overview|Analytics|CRM \/ Sales|Revenue|Settings|Billing & plans)$/.test(label ?? "")))
    const context = [
      `Page: ${router.path}`,
      "For dashboard stats, use the displayed value from query or snapshot when answering.",
      ...(nav?.length ? [`Navigation (ref → label): ${nav.map(({ ref, label, component }) => `${ref} → ${component === "sidebar" ? "Sidebar" : label}`).join(", ")}`] : []),
      ...observations.values(),
    ].join("\n").slice(0, 768)
    observations.clear()
    const task: Task = {
      id: crypto.randomUUID(), controller: new AbortController(), context, writes: [],
      permission: { mode: permissionMode, all: false },
    }
    active = task
    undoable = null
    undoWarning = undefined
    working = true
    turns = [...turns.slice(-19).map((turn) => ({ ...turn, undoLabel: undefined })), { id: task.id, request, changes: [] }]
    const record = (line: string) => updateTurn(task.id, (turn) => ({ ...turn, changes: [...turn.changes, line] }))
    const unsubscribe = subscribeAskWrites((write) => {
      if (write.action.type === "period/set") return
      task.writes.push(write.action.type)
      record(translate(store.state.appearance.language, changeLine(write)))
    })
    const unsubscribeMotion = frontdeskMotion.subscribe(({ value }) => {
      if (isAskAgentChange()) record(`Motion style set to ${value}`)
    })
    const toastIds: string[] = []
    let lastToastOrder = toaster.toasts()[0]?.order ?? 0
    const unsubscribeToasts = toaster.subscribe(() => {
      const [toast] = toaster.toasts()
      if (!toast || toast.order <= lastToastOrder) return
      lastToastOrder = toast.order
      if (isAskAgentChange()) toastIds.push(toast.id)
    })
    try {
      await runAskPointerTask(() => work(task))
    } catch {
      if (!task.controller.signal.aborted) {
        task.answer = ""
        notice = { message: t(unavailableMessage), fallback: true }
      }
    } finally {
      unsubscribe()
      unsubscribeMotion()
      unsubscribeToasts()
      const after = checkpoint()
      const label = task.writes.some(reversible) && sameRestoreScope(before.state, after.state) ? "Undo changes" : undefined
      if (label) undoable = { id: task.id, before, after, editedDuring: editedSince(before), toastIds }
      const answer = task.answer ?? (task.writes.length ? "" : t("Ask couldn't complete that request."))
      updateTurn(task.id, (turn) => ({ ...turn, answer, refused: isAskRefusal(answer), undoLabel: label }))
      active = null
      working = false
      if (!open) unread = true
    }
  }

  $effect(() => {
    const request = pending
    if (!request || !open || access.status === "checking") return
    untrack(() => {
      pending = undefined
      if (access.status === "ready") {
        void runTask(request, async (task) => {
          await chat.sendMessage({ id: task.id, role: "user", parts: [{ type: "text", text: request }] })
          if (task.answer === undefined && !task.controller.signal.aborted) {
            task.answer = ""
            notice = { message: t("Live Ask couldn't finish this request."), fallback: true }
          }
        })
      }
    })
  })

  function send(input: string) {
    const text = input.trim().slice(0, ASK_MAX_MESSAGE_LENGTH)
    if (!enabled || !text || active || pending || access.status === "unavailable") return
    notice = undefined
    pending = text
  }

  function interrupt(takeOver: boolean) {
    const task = active
    if (task) {
      task.answer = takeOver ? t("You took over. Changes so far are kept.") : t("Stopped. Changes so far are kept.")
      task.controller.abort()
      void chat.stop()
    }
    if (takeOver) pointer.takeOver()
  }

  function applyUndo(id: string, allowLaterEdits = false) {
    const saved = undoable
    if (!saved || saved.id !== id || active || !sameRestoreScope(saved.before.state, checkpoint().state)) return
    restore(saved.before, allowLaterEdits ? checkpoint() : saved.after)
    for (const toastId of saved.toastIds) toaster.dismiss(toastId)
    undoable = null
    undoWarning = undefined
    updateTurn(id, (turn) => ({ ...turn, undoLabel: undefined, undone: true }))
  }

  function undo(id: string) {
    const saved = undoable
    if (!saved || saved.id !== id || active || !sameRestoreScope(saved.before.state, checkpoint().state)) return
    if (saved.editedDuring || editedSince(saved.after)) undoWarning = id
    else applyUndo(id)
  }

  const streamed = $derived([...chat.messages].reverse().find((message) => message.role === "user")?.id === active?.id
    ? answerOf(chat.messages.at(-1))
    : "")
  const undoInScope = $derived(!!undoable && sameRestoreScope(undoable.before.state, store.state))
  const displayed = $derived(turns.map((turn) => {
    if (working && streamed && turn.id === active?.id) return { ...turn, answer: streamed }
    if (turn.undoLabel && !undoInScope) return { ...turn, undoLabel: undefined }
    return turn
  }))
  const example = $derived((access.status === "unavailable" || notice?.fallback) ? access.example : undefined)
  const fallbackAction = $derived(example ? {
    label: example.label,
    run() {
      const bridge = getAgent()
      if (!bridge) return
      void runTask(example.request, async (task) => {
        const answer = await example.run(bridge, router.path, task.controller.signal, task.permission)
        if (!task.controller.signal.aborted) task.answer = answer
      })
    },
  } : undefined)
  const fallbackNotice = $derived(access.status === "unavailable" ? t(unavailableMessage) : pending ? access.waitMessage : undefined)

  return setContext<Ask>(askKey, {
    get enabled() { return enabled },
    get open() { return open },
    get draftSuggestion() { return draftSuggestion },
    get working() { return working },
    get unread() { return unread },
    get permissionMode() { return permissionMode },
    setPermissionMode,
    get turns() { return displayed },
    suggestions,
    send,
    undo,
    get canSend() { return !working && !pending && access.status !== "unavailable" },
    get remainingTries() { return access.remainingTries?.(chat.messages.map(({ metadata }) => metadata), notice?.detail) },
    show: () => { if (enabled) setOpen(true) },
    close: () => {
      setOpen(false)
      pending = undefined
      if (router.query.has("ask")) router.setQuery({ ask: null })
    },
    stop: () => interrupt(false),
    takeOver: () => interrupt(true),
    get notice() { return notice?.message ?? fallbackNotice },
    get fallbackAction() { return fallbackAction },
    get challenge() { return access.challenge },
    get undoWarning() {
      const id = undoWarning
      return id && undoInScope ? { confirm: () => applyUndo(id, true), cancel: () => { undoWarning = undefined } } : undefined
    },
  })
}
