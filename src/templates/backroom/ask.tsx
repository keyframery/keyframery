"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai"
import * as React from "react"

import { isAskAgentChange, pointer, runAskPointerTask, runAskSteps, startAgent, type AskPermission } from "./agent"
import { backroomMotion } from "./appearance"
import { AskAccessContext, unavailableMessage, type AskAccess } from "./ask-access"
import { askConfig, type AskPermissionMode, type AskSuggestion } from "./ask-config"
import { ASK_MAX_MESSAGE_LENGTH, isAskRefusal, type AskMetadata } from "./ask-contract"
import { compactObservation } from "./ask-observation"
import { useRouter } from "./router"
import { toaster, useStore, workspaceOf, type StoreCheckpoint, type StoreWrite } from "./store"

const { modes, suggestions } = askConfig
const defaultMode = modes.includes(askConfig.defaultMode) ? askConfig.defaultMode : modes[0]
const permissionStorage = askConfig.rememberMode ? "localStorage" : "sessionStorage"

type Notice = { message: string; fallback?: boolean; detail?: unknown }

type Message = UIMessage<AskMetadata>
type Turn = {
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
  writes: (StoreWrite["action"]["type"] | "receipt")[]
  context: string
  permission: AskPermission
  answer?: string
  ended?: boolean
}
type Undo = { id: string; before: StoreCheckpoint; after: StoreCheckpoint; editedDuring: boolean; toastIds: string[] }

type Ask = {
  enabled: boolean
  open: boolean
  show(): void
  close(): void
  draftSuggestion?: string
  working: boolean
  permissionMode: AskPermissionMode
  setPermissionMode(mode: AskPermissionMode): void
  canSend: boolean
  footer?: React.ReactNode
  turns: readonly Turn[]
  suggestions: readonly AskSuggestion[]
  send(text: string): void
  stop(): void
  takeOver(): void
  undo(id: string): void
  fallbackAction?: { label: string; run(): void }
  notice?: string
  accessControls?: React.ReactNode
  undoWarning?: { confirm(): void; cancel(): void }
}

const AskContext = React.createContext<Ask | null>(null)
const permissionKey = "keyframery:backroom:ask-before-changes"
export function useAsk() {
  const context = React.use(AskContext)
  if (!context) throw new Error("Ask must be used inside Backroom.")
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
  if (action.type === "order/fulfil") return `#${action.number} fulfilled`
  if (action.type === "appearance/set") {
    const { theme, sidebar, density, dir, speed } = action.patch
    return [
      theme && (theme === "system" ? "Theme follows the system" : `Theme set to ${theme}`),
      sidebar && `Sidebar style set to ${sidebar}`,
      density && `Density set to ${density}`,
      dir && `Reading direction set to ${dir === "rtl" ? "right to left" : "left to right"}`,
      speed !== undefined && `Motion speed set to ${speed}×`,
    ].filter(Boolean).join(" · ")
  }
  if (action.type === "workspace/switch") return `Switched to ${workspaceOf(state).name}`
  if (action.type === "notifications/read") {
    if (action.ids === "all") return "Marked all notifications as read"
    const titles = state.notifications.filter(({ id }) => action.ids.includes(id)).map(({ title }) => `“${title}”`)
    return `Marked ${titles.join(", ")} as read`
  }
  if (action.type === "inventory/adjust") {
    const { variantId, from, to } = action.adjustment
    const product = state.products.find((item) => item.variants.some((variant) => variant.id === variantId))
    const variant = product?.variants.find(({ id }) => id === variantId)
    if (product && variant) return `${product.name} ${variant.size} ${variant.finish}: ${from} → ${to} available`
  }
  return confirmation ?? "Saved changes"
}

function reversible(type: Task["writes"][number]) {
  return !["appearance/set", "session/signIn", "session/signOut", "workspace/switch", "period/set"].includes(type)
}

export function AskProvider({ endpoint, children }: { endpoint: string | null; children: React.ReactNode }) {
  const Access = React.use(AskAccessContext)
  const [open, setOpen] = React.useState(false)
  return (
    <Access endpoint={endpoint} open={open}>
      {(access) => (
        <AskSession access={access} endpoint={endpoint} open={access.enabled && open} setOpen={setOpen}>
          {children}
        </AskSession>
      )}
    </Access>
  )
}

function AskSession({ access, endpoint, open, setOpen, children }: {
  access: AskAccess
  endpoint: string | null
  open: boolean
  setOpen(open: boolean): void
  children: React.ReactNode
}) {
  const { checkpoint, restore, editedSince, subscribeAskWrites } = useStore()
  const router = useRouter()
  const { enabled } = access
  const [pending, setPending] = React.useState<string>()
  const [working, setWorking] = React.useState(false)
  const [permissionMode, setPermission] = React.useState(defaultMode)
  const [turns, setTurns] = React.useState<Turn[]>([])
  const [notice, setNotice] = React.useState<Notice>()
  const [undoWarning, setUndoWarning] = React.useState<string>()
  const active = React.useRef<Task | null>(null)
  const undoable = React.useRef<Undo | null>(null)
  const observations = React.useRef(new Map<string, string>())
  const deepLink = router.query.get("ask")
  const draftSuggestion = suggestions.find(({ id }) => id === deepLink)?.text

  React.useEffect(() => {
    try {
      const saved = window[permissionStorage].getItem(permissionKey)
      const mode = modes.find((entry) => entry === saved)
      if (mode) setPermission(mode)
    } catch { /* Storage may be unavailable. */ }
  }, [])

  function setPermissionMode(mode: AskPermissionMode) {
    if (active.current || !modes.includes(mode)) return
    setPermission(mode)
    try { window[permissionStorage].setItem(permissionKey, mode) } catch { /* Use the in-memory setting. */ }
  }

  React.useEffect(() => {
    if (enabled && (deepLink === "1" || draftSuggestion)) setOpen(true)
  }, [deepLink, draftSuggestion, enabled])

  React.useEffect(() => {
    if (!enabled) return
    return startAgent()?.subscribe((change) => {
      if (active.current || change.source === "agent" || !change.label || change.value === "[redacted]") return
      const value = change.value
      if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") return
      const key = `${change.label} ${change.key}`
      observations.current.delete(key)
      observations.current.set(key, redact(`${key}: ${String(value)}`).slice(0, 100))
      if (observations.current.size > 8) observations.current.delete(observations.current.keys().next().value!)
    })
  }, [enabled])

  const transport = React.useMemo(() => new DefaultChatTransport<Message>({
    api: endpoint ?? undefined,
    prepareSendMessagesRequest({ messages }) {
      return { body: { messages: compactHistory(messages), context: active.current?.context } }
    },
  }), [endpoint])

  const { messages, sendMessage, addToolOutput, stop: stopChat } = useChat<Message>({
    transport,
    sendAutomaticallyWhen: (state) => !!active.current && !active.current.ended &&
      !active.current.controller.signal.aborted && lastAssistantMessageIsCompleteWithToolCalls(state),
    onError(error) {
      if (active.current?.controller.signal.aborted) return
      let detail: { code?: string; reason?: string } | undefined
      try { detail = JSON.parse(error.message) ?? undefined } catch { /* The model can fail while streaming. */ }
      const described = access.describeError?.(detail)
      const message = described ?? (detail?.code === "limit"
        ? "Ask reached this task’s limit. Changes so far are kept."
        : unavailableMessage)
      setNotice({ message, detail, fallback: !described || detail?.code === "limit" })
      if (active.current) active.current.answer = ""
    },
    onFinish({ message, isError, isAbort }) {
      if (!active.current || isError || isAbort) return
      const answer = answerOf(message)
      if (answer) active.current.answer = answer
    },
    async onToolCall({ toolCall }) {
      const task = active.current
      const bridge = startAgent()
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
      // useChat runs onToolCall inside its stream job. The output is queued without waiting on that job.
      void addToolOutput({ tool: toolName, toolCallId, output: toolData(result) })
    },
  })

  React.useEffect(() => () => {
    active.current?.controller.abort()
    void stopChat()
  }, [stopChat])

  function updateTurn(id: string, update: (turn: Turn) => Turn) {
    setTurns((now) => now.map((turn) => turn.id === id ? update(turn) : turn))
  }

  async function runTask(request: string, work: (task: Task) => Promise<void>) {
    if (active.current) return
    const before = checkpoint()
    const nav = startAgent()?.snapshot().filter(({ label, component, section, offPage }) =>
      !offPage && !section && component === "button" && /^(?:Open sidebar|Inventory|Orders(?: \d+ to do)?)$/.test(label ?? ""))
    const context = [
      `Page: ${router.path}`,
      ...(nav?.length ? [`Navigation (ref → label): ${nav.map(({ ref, label }) => `${ref} → ${label}`).join(", ")}`] : []),
      ...observations.current.values(),
    ].join("\n").slice(0, 768)
    observations.current.clear()
    const task: Task = {
      id: crypto.randomUUID(), controller: new AbortController(), context, writes: [],
      permission: { mode: permissionMode, all: false },
    }
    active.current = task
    undoable.current = null
    setUndoWarning(undefined)
    setWorking(true)
    setTurns((now) => [...now.slice(-19).map((turn) => ({ ...turn, undoLabel: undefined })), { id: task.id, request, changes: [] }])
    const record = (line: string) => updateTurn(task.id, (turn) => ({ ...turn, changes: [...turn.changes, line] }))
    const unsubscribe = subscribeAskWrites((write) => {
      if (write.action.type === "period/set") return
      task.writes.push(write.action.type === "inventory/adjust" && write.action.adjustment.reason === "received" ? "receipt" : write.action.type)
      record(changeLine(write))
    })
    const unsubscribeMotion = backroomMotion.subscribe(({ value }) => {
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
        setNotice({ message: unavailableMessage, fallback: true })
      }
    } finally {
      unsubscribe()
      unsubscribeMotion()
      unsubscribeToasts()
      const reversibleWrites = task.writes.filter(reversible)
      const [first] = reversibleWrites
      const label = reversibleWrites.length === 0 ? undefined
        : reversibleWrites.length === 1 && first === "receipt" ? "Undo receipt"
        : reversibleWrites.length === 1 && first === "order/fulfil" ? "Undo fulfilment" : "Undo changes"
      if (label) undoable.current = { id: task.id, before, after: checkpoint(), editedDuring: editedSince(before), toastIds }
      const answer = task.answer ?? (task.writes.length ? "" : "Ask couldn't complete that request.")
      updateTurn(task.id, (turn) => ({ ...turn, answer, refused: isAskRefusal(answer), undoLabel: label }))
      active.current = null
      setWorking(false)
    }
  }

  React.useEffect(() => {
    if (!pending || !open || access.status === "checking") return
    setPending(undefined)
    if (access.status === "ready") {
      void runTask(pending, async (task) => {
        await sendMessage({ id: task.id, role: "user", parts: [{ type: "text", text: pending }] })
        if (task.answer === undefined && !task.controller.signal.aborted) {
          task.answer = ""
          setNotice({ message: "Live Ask couldn't finish this request.", fallback: true })
        }
      })
    }
  }, [pending, open, access.status])

  function send(input: string) {
    const text = input.trim().slice(0, ASK_MAX_MESSAGE_LENGTH)
    if (!enabled || !text || active.current || pending || access.status === "unavailable") return
    setNotice(undefined)
    setPending(text)
  }

  function interrupt(takeOver: boolean) {
    const task = active.current
    if (task) {
      task.answer = takeOver ? "You took over. Changes so far are kept." : "Stopped. Changes so far are kept."
      task.controller.abort()
      void stopChat()
    }
    if (takeOver) pointer.takeOver()
  }

  function applyUndo(id: string) {
    const saved = undoable.current
    if (!saved || saved.id !== id || active.current) return
    restore(saved.before)
    for (const toastId of saved.toastIds) toaster.dismiss(toastId)
    undoable.current = null
    setUndoWarning(undefined)
    updateTurn(id, (turn) => ({ ...turn, undoLabel: undefined, undone: true }))
  }

  function undo(id: string) {
    const saved = undoable.current
    if (!saved || saved.id !== id || active.current) return
    if (saved.editedDuring || editedSince(saved.after)) setUndoWarning(id)
    else applyUndo(id)
  }

  const streamed = messages.findLast((message) => message.role === "user")?.id === active.current?.id
    ? answerOf(messages.at(-1))
    : ""
  const displayed = working && streamed && active.current
    ? turns.map((turn) => turn.id === active.current?.id ? { ...turn, answer: streamed } : turn)
    : turns
  const example = (access.status === "unavailable" || notice?.fallback) ? access.example : undefined
  const fallbackAction = example ? {
    label: example.label,
    run() {
      const bridge = startAgent()
      if (!bridge) return
      void runTask(example.request, async (task) => {
        const answer = await example.run(bridge, router.path, task.controller.signal, task.permission)
        if (!task.controller.signal.aborted) task.answer = answer
      })
    },
  } : undefined
  const fallbackNotice = access.status === "unavailable" ? unavailableMessage : pending ? access.waitMessage : undefined

  return (
    <AskContext value={{
      enabled, open, draftSuggestion, working, permissionMode, setPermissionMode, turns: displayed, suggestions, send, undo,
      canSend: !working && !pending && access.status !== "unavailable",
      footer: access.footer?.(messages.map(({ metadata }) => metadata), notice?.detail),
      show: () => enabled && setOpen(true),
      close: () => {
        if (active.current) return
        setOpen(false)
        setPending(undefined)
        if (router.query.has("ask")) router.setQuery({ ask: null })
      },
      stop: () => interrupt(false), takeOver: () => interrupt(true),
      notice: notice?.message ?? fallbackNotice,
      fallbackAction,
      accessControls: access.controls,
      undoWarning: undoWarning ? { confirm: () => applyUndo(undoWarning), cancel: () => setUndoWarning(undefined) } : undefined,
    }}>
      {children}
    </AskContext>
  )
}
