"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai"
import * as React from "react"

import { askPermissionModes, isAskAgentChange, pointer, runAskSteps, startAgent, type AskPermission, type AskPermissionMode } from "./agent"
import { backroomMotion } from "./appearance"
import { ASK_MAX_MESSAGE_LENGTH, isAskRefusal, type AskError, type AskMetadata } from "./ask-contract"
import { playReceipt } from "./ask-example"
import { hostedAskEndpoint, unavailableMessage, useHostedAsk } from "./ask-hosted"
import { compactObservation } from "./ask-observation"
import { useRouter } from "./router"
import { useStore, workspaceOf, type StoreCheckpoint, type StoreWrite } from "./store"

const suggestions = [
  { id: "receive-stock", text: "Receive 12 Pebble shore frames" },
  { id: "fulfil-order", text: "Fulfil Matteo Gallagher's order #1460" },
  { id: "out-of-stock", text: "Show out-of-stock variants" },
  { id: "paid-unshipped", text: "Show paid orders that haven't shipped" },
] as const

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
type Undo = { id: string; before: StoreCheckpoint; after: StoreCheckpoint; editedDuring: boolean }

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
  remainingTries?: number
  turns: readonly Turn[]
  suggestions: readonly { id: string; text: string }[]
  send(text: string): void
  stop(): void
  takeOver(): void
  undo(id: string): void
  playExample?: () => void
  notice?: string
  challenge?: React.ReactNode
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

export function AskProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const { checkpoint, restore, editedSince, subscribeAskWrites } = useStore()
  const router = useRouter()
  const endpoint = enabled ? hostedAskEndpoint : null
  const [open, setOpen] = React.useState(false)
  const [pending, setPending] = React.useState<string>()
  const [working, setWorking] = React.useState(false)
  const [permissionMode, setPermission] = React.useState<AskPermissionMode>("every")
  const [turns, setTurns] = React.useState<Turn[]>([])
  const [notice, setNotice] = React.useState<AskError>()
  const [undoWarning, setUndoWarning] = React.useState<string>()
  const active = React.useRef<Task | null>(null)
  const undoable = React.useRef<Undo | null>(null)
  const observations = React.useRef(new Map<string, string>())
  const host = useHostedAsk(endpoint, open)
  const deepLink = router.query.get("ask")
  const draftSuggestion = suggestions.find(({ id }) => id === deepLink)?.text

  React.useEffect(() => {
    try {
      const mode = sessionStorage.getItem(permissionKey)
      if (mode && Object.hasOwn(askPermissionModes, mode)) setPermission(mode as AskPermissionMode)
    } catch { /* Session storage may be unavailable. */ }
  }, [])

  function setPermissionMode(mode: AskPermissionMode) {
    if (active.current) return
    setPermission(mode)
    try { sessionStorage.setItem(permissionKey, mode) } catch { /* Use the in-memory setting. */ }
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
    api: hostedAskEndpoint,
    prepareSendMessagesRequest({ messages }) {
      return { body: { messages: compactHistory(messages), context: active.current?.context } }
    },
  }), [])

  const { messages, sendMessage, addToolOutput, stop: stopChat } = useChat<Message>({
    transport,
    sendAutomaticallyWhen: (state) => !!active.current && !active.current.ended &&
      !active.current.controller.signal.aborted && lastAssistantMessageIsCompleteWithToolCalls(state),
    onError(error) {
      if (active.current?.controller.signal.aborted) return
      let problem: AskError = { code: "unavailable", message: unavailableMessage }
      try {
        const parsed = JSON.parse(error.message) as Partial<AskError>
        if (parsed.code === "limit") problem = {
          code: parsed.code,
          reason: parsed.reason,
          message: parsed.reason === "task" ? "Ask reached this task’s limit. Changes so far are kept."
            : parsed.reason === "daily" ? "You’ve used today’s Ask tries."
            : "Ask has reached its limit for now.",
        }
        if (parsed.code === "verification") problem = { code: parsed.code, message: "Please verify access and try again." }
      } catch { /* The gateway can also fail while streaming. */ }
      if (problem.code === "verification") host.refresh()
      setNotice(problem)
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
    pointer.resume()
    pointer.reset()
    try {
      await pointer.session(() => work(task))
    } catch {
      if (!task.controller.signal.aborted) {
        task.answer = ""
        setNotice({ code: "unavailable", message: unavailableMessage })
      }
    } finally {
      unsubscribe()
      unsubscribeMotion()
      const reversibleWrites = task.writes.filter(reversible)
      const [first] = reversibleWrites
      const label = reversibleWrites.length === 0 ? undefined
        : reversibleWrites.length === 1 && first === "receipt" ? "Undo receipt"
        : reversibleWrites.length === 1 && first === "order/fulfil" ? "Undo fulfilment" : "Undo changes"
      if (label) undoable.current = { id: task.id, before, after: checkpoint(), editedDuring: editedSince(before) }
      const answer = task.answer ?? (task.writes.length ? "" : "Ask couldn't complete that request.")
      updateTurn(task.id, (turn) => ({ ...turn, answer, refused: isAskRefusal(answer), undoLabel: label }))
      active.current = null
      setWorking(false)
    }
  }

  React.useEffect(() => {
    if (!pending || !open || host.status === "checking") return
    setPending(undefined)
    if (host.status === "ready") {
      void runTask(pending, async (task) => {
        await sendMessage({ id: task.id, role: "user", parts: [{ type: "text", text: pending }] })
        if (task.answer === undefined && !task.controller.signal.aborted) {
          task.answer = ""
          setNotice({ code: "unavailable", message: "Live Ask couldn't finish this request." })
        }
      })
    }
  }, [pending, open, host.status])

  function send(input: string) {
    const text = input.trim().slice(0, ASK_MAX_MESSAGE_LENGTH)
    if (!enabled || !text || active.current || pending || host.status === "unavailable") return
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
  const canPlayExample = host.status === "unavailable" || notice?.code === "limit" || notice?.code === "unavailable"
  const playExample = canPlayExample ? () => {
    const bridge = startAgent()
    if (!bridge) return
    void runTask(suggestions[0].text, async (task) => {
      const answer = await playReceipt(bridge, router.path, task.controller.signal, task.permission)
      if (!task.controller.signal.aborted) task.answer = answer
    })
  } : undefined
  const fallbackNotice = host.status === "unavailable" ? unavailableMessage : pending ? "Verifying access…" : undefined
  const remainingTries = notice?.reason === "daily" ? 0 : messages.findLast((message) =>
    message.metadata?.remainingTries !== undefined)?.metadata?.remainingTries ?? host.remainingTries

  return (
    <AskContext value={{
      enabled, open, draftSuggestion, working, permissionMode, setPermissionMode, turns: displayed, suggestions, send, undo,
      canSend: !working && !pending && host.status !== "unavailable",
      remainingTries,
      show: () => enabled && setOpen(true),
      close: () => {
        if (active.current) return
        setOpen(false)
        setPending(undefined)
        if (router.query.has("ask")) router.setQuery({ ask: null })
      },
      stop: () => interrupt(false), takeOver: () => interrupt(true),
      notice: notice?.message ?? fallbackNotice,
      playExample,
      challenge: host.challenge,
      undoWarning: undoWarning ? { confirm: () => applyUndo(undoWarning), cancel: () => setUndoWarning(undefined) } : undefined,
    }}>
      {children}
    </AskContext>
  )
}
