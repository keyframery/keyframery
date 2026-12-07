/* Ask: the live chat session behind the widget. One task at a time, through the agent bridge, with the
   same approvals, permission modes and per-task Undo as React's ask.tsx. `@ai-sdk/vue` stands in for
   `@ai-sdk/react`. */
import { useChat } from "@ai-sdk/vue"
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai"
import { computed, inject, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch, type InjectionKey, type VNode } from "vue"

import { getAgent, isAskAgentChange, isFrontdeskRef, pointer, runAskPointerTask, runAskSteps, type AskPermission } from "./agent"
import { frontdeskMotion } from "./appearance"
import { unavailableMessage, useAskAccess } from "./ask-access"
import { askConfig, type AskPermissionMode, type AskSuggestion } from "./ask-config"
import { ASK_MAX_MESSAGE_LENGTH, isAskRefusal, type AskMetadata } from "./ask-contract"
import { compactObservation } from "./ask-observation"
import { translate, useT } from "./i18n"
import { useRouter } from "./router"
import { sameRestoreScope, toaster, useStore, type StoreCheckpoint, type StoreWrite } from "./store"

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
  readonly footer?: VNode
  readonly turns: readonly Turn[]
  readonly suggestions: readonly AskSuggestion[]
  send(text: string): void
  stop(): void
  takeOver(): void
  undo(id: string): void
  readonly fallbackAction?: { label: string; run(): void }
  readonly notice?: string
  readonly accessControls?: VNode
  readonly undoWarning?: { confirm(): void; cancel(): void }
}

const askKey: InjectionKey<Ask> = Symbol("frontdesk-ask")
const permissionKey = "keyframery:frontdesk:ask-before-changes"
export function useAsk() {
  const context = inject(askKey, null)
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

/** Starts the Ask session for Frontdesk and shares it with the widget and the pointer. */
export function provideAsk(endpoint: () => string | null, available: () => boolean) {
  const requested = ref(false)
  const accessRef = useAskAccess(endpoint, () => requested.value, available)
  const t = useT()
  const { state, checkpoint, restore, editedSince, subscribeAskWrites } = useStore()
  const router = useRouter()
  const enabled = computed(() => accessRef.value.enabled)
  const open = computed(() => enabled.value && requested.value)
  const setOpen = (next: boolean) => { requested.value = next }
  const pending = ref<string>()
  const working = ref(false)
  const unread = ref(false)
  watch(open, (now) => { if (now) unread.value = false })
  const permissionMode = ref<AskPermissionMode>(defaultMode)
  const turns = ref<Turn[]>([])
  const notice = shallowRef<Notice>()
  const undoWarning = ref<string>()
  const active = shallowRef<Task | null>(null)
  const undoable = shallowRef<Undo | null>(null)
  const observations = new Map<string, string>()
  const deepLink = computed(() => router.query.get("ask"))
  const draftSuggestion = computed(() => suggestions.find(({ id }) => id === deepLink.value)?.text)

  onMounted(() => {
    try {
      const saved = window[permissionStorage].getItem(permissionKey)
      const mode = modes.find((entry) => entry === saved)
      if (mode) permissionMode.value = mode
    } catch { /* Storage may be unavailable. */ }

    watch(() => [deepLink.value, draftSuggestion.value, enabled.value] as const, ([link, draft, on]) => {
      if (on && (link === "1" || draft)) setOpen(true)
    }, { immediate: true })

    watch(enabled, (on, _, onCleanup) => {
      if (!on) return
      const unsubscribe = getAgent()?.subscribe((change) => {
        if (!isFrontdeskRef(change.ref) || active.value || change.source === "agent" || !change.label || change.value === "[redacted]") return
        const value = change.value
        if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") return
        const key = `${change.label} ${change.key}`
        observations.delete(key)
        observations.set(key, redact(`${key}: ${String(value)}`).slice(0, 100))
        if (observations.size > 8) observations.delete(observations.keys().next().value!)
      })
      onCleanup(() => unsubscribe?.())
    }, { immediate: true })
  })

  function setPermissionMode(mode: AskPermissionMode) {
    if (active.value || !modes.includes(mode)) return
    permissionMode.value = mode
    try { window[permissionStorage].setItem(permissionKey, mode) } catch { /* Use the in-memory setting. */ }
  }

  const makeTransport = (url: string | null) => new DefaultChatTransport<Message>({
    api: url ?? undefined,
    prepareSendMessagesRequest({ messages }) {
      return { body: { template: "frontdesk", messages: compactHistory(messages), context: active.value?.context } }
    },
  })
  const transport = shallowRef(makeTransport(endpoint()))
  let session = 0

  const { messages, sendMessage, addToolOutput, stop: stopChat } = useChat<Message>(() => {
    const currentSession = session
    return {
      transport: transport.value,
      sendAutomaticallyWhen: (chat) => !!active.value && !active.value.ended &&
        !active.value.controller.signal.aborted && lastAssistantMessageIsCompleteWithToolCalls(chat),
      onError(error) {
        if (currentSession !== session || active.value?.controller.signal.aborted) return
        let detail: { code?: string; reason?: string } | undefined
        try { detail = JSON.parse(error.message) ?? undefined } catch { /* The model can fail while streaming. */ }
        const described = accessRef.value.describeError?.(detail)
        const message = described ?? (detail?.code === "limit"
          ? t("Ask reached this task’s limit. Changes so far are kept.")
          : t(unavailableMessage))
        notice.value = { message, detail, fallback: !described || detail?.code === "limit" }
        if (active.value) active.value.answer = ""
      },
      onFinish({ message, isError, isAbort }) {
        if (currentSession !== session || !active.value || isError || isAbort) return
        const answer = answerOf(message)
        if (answer) active.value.answer = answer
      },
      async onToolCall({ toolCall }) {
        const task = active.value
        const bridge = getAgent()
        if (currentSession !== session || !task || !bridge) return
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
        if (currentSession === session) void addToolOutput({ tool: toolName, toolCallId, output: toolData(result) })
      },
    }
  })

  watch(endpoint, (url) => {
    interrupt(false)
    session++
    transport.value = makeTransport(url)
    turns.value = []
    pending.value = undefined
    notice.value = undefined
    undoable.value = null
    undoWarning.value = undefined
    unread.value = false
  }, { flush: "sync" })

  onBeforeUnmount(() => {
    active.value?.controller.abort()
    void stopChat()
  })

  function updateTurn(id: string, update: (turn: Turn) => Turn) {
    turns.value = turns.value.map((turn) => turn.id === id ? update(turn) : turn)
  }

  async function runTask(request: string, work: (task: Task) => Promise<void>) {
    if (!enabled.value || active.value) return
    const taskSession = session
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
      permission: { mode: permissionMode.value, all: false },
    }
    active.value = task
    undoable.value = null
    undoWarning.value = undefined
    working.value = true
    turns.value = [...turns.value.slice(-19).map((turn) => ({ ...turn, undoLabel: undefined })), { id: task.id, request, changes: [] }]
    const record = (line: string) => updateTurn(task.id, (turn) => ({ ...turn, changes: [...turn.changes, line] }))
    const unsubscribe = subscribeAskWrites((write) => {
      if (write.action.type === "period/set") return
      task.writes.push(write.action.type)
      record(translate(state.appearance.language, changeLine(write)))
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
        notice.value = { message: t(unavailableMessage), fallback: true }
      }
    } finally {
      unsubscribe()
      unsubscribeMotion()
      unsubscribeToasts()
      active.value = null
      working.value = false
      if (taskSession !== session) return
      const after = checkpoint()
      const label = task.writes.some(reversible) && sameRestoreScope(before.state, after.state) ? "Undo changes" : undefined
      if (label) undoable.value = { id: task.id, before, after, editedDuring: editedSince(before), toastIds }
      const answer = task.answer ?? (task.writes.length ? "" : t("Ask couldn't complete that request."))
      updateTurn(task.id, (turn) => ({ ...turn, answer, refused: isAskRefusal(answer), undoLabel: label }))
      if (!open.value) unread.value = true
    }
  }

  watch(() => [pending.value, open.value, accessRef.value.status] as const, ([text, isOpen, status]) => {
    if (!text || !isOpen || status === "checking") return
    pending.value = undefined
    if (status === "ready") {
      void runTask(text, async (task) => {
        await sendMessage({ id: task.id, role: "user", parts: [{ type: "text", text }] })
        if (task.answer === undefined && !task.controller.signal.aborted) {
          task.answer = ""
          notice.value = { message: t("Live Ask couldn't finish this request."), fallback: true }
        }
      })
    }
  })

  function send(input: string) {
    const text = input.trim().slice(0, ASK_MAX_MESSAGE_LENGTH)
    if (!enabled.value || !text || active.value || pending.value || accessRef.value.status === "unavailable") return
    notice.value = undefined
    pending.value = text
  }

  function interrupt(takeOver: boolean) {
    const task = active.value
    if (task) {
      task.answer = takeOver ? t("You took over. Changes so far are kept.") : t("Stopped. Changes so far are kept.")
      task.controller.abort()
      void stopChat()
    }
    if (takeOver) pointer.takeOver()
  }

  function applyUndo(id: string, allowLaterEdits = false) {
    const saved = undoable.value
    if (!saved || saved.id !== id || active.value || !sameRestoreScope(saved.before.state, checkpoint().state)) return
    restore(saved.before, allowLaterEdits ? checkpoint() : saved.after)
    for (const toastId of saved.toastIds) toaster.dismiss(toastId)
    undoable.value = null
    undoWarning.value = undefined
    updateTurn(id, (turn) => ({ ...turn, undoLabel: undefined, undone: true }))
  }

  function undo(id: string) {
    const saved = undoable.value
    if (!saved || saved.id !== id || active.value || !sameRestoreScope(saved.before.state, checkpoint().state)) return
    if (saved.editedDuring || editedSince(saved.after)) undoWarning.value = id
    else applyUndo(id)
  }

  const streamed = computed(() => [...messages.value].reverse().find((message) => message.role === "user")?.id === active.value?.id
    ? answerOf(messages.value.at(-1))
    : "")
  const undoInScope = computed(() => !!undoable.value && sameRestoreScope(undoable.value.before.state, state))
  const displayed = computed(() => turns.value.map((turn) => {
    if (working.value && streamed.value && turn.id === active.value?.id) return { ...turn, answer: streamed.value }
    if (turn.undoLabel && !undoInScope.value) return { ...turn, undoLabel: undefined }
    return turn
  }))
  const fallbackAction = computed(() => {
    const access = accessRef.value
    const example = (access.status === "unavailable" || notice.value?.fallback) ? access.example : undefined
    return example ? {
      label: example.label,
      run() {
        const bridge = getAgent()
        if (!bridge) return
        void runTask(example.request, async (task) => {
          const answer = await example.run(bridge, router.path, task.controller.signal, task.permission)
          if (!task.controller.signal.aborted) task.answer = answer
        })
      },
    } : undefined
  })
  const fallbackNotice = computed(() => accessRef.value.status === "unavailable" ? t(unavailableMessage) : pending.value ? accessRef.value.waitMessage : undefined)

  const ask: Ask = {
    get enabled() { return enabled.value },
    get open() { return open.value },
    get draftSuggestion() { return draftSuggestion.value },
    get working() { return working.value },
    get unread() { return unread.value },
    get permissionMode() { return permissionMode.value },
    setPermissionMode,
    get turns() { return displayed.value },
    suggestions,
    send,
    undo,
    get canSend() { return enabled.value && !working.value && !pending.value && accessRef.value.status !== "unavailable" },
    get footer() { return accessRef.value.footer?.(messages.value.map(({ metadata }) => metadata), notice.value?.detail) },
    show: () => { if (enabled.value) setOpen(true) },
    close: () => {
      setOpen(false)
      pending.value = undefined
      if (router.query.has("ask")) router.setQuery({ ask: null })
    },
    stop: () => interrupt(false),
    takeOver: () => interrupt(true),
    get notice() { return notice.value?.message ?? fallbackNotice.value },
    get fallbackAction() { return fallbackAction.value },
    get accessControls() { return accessRef.value.controls },
    get undoWarning() {
      const id = undoWarning.value
      return id && undoInScope.value ? { confirm: () => applyUndo(id, true), cancel: () => { undoWarning.value = undefined } } : undefined
    },
  }
  provide(askKey, ask)
  return ask
}
