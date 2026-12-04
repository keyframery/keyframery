/* One UI SDK bridge and approval policy for Backroom and WebMCP. */
import { dispatch, type ChangeSource } from "@ui-sdk/core"
import { createAgent, registerTools, type AgentAction } from "@ui-sdk/react/agent"
import { elementOf } from "@ui-sdk/react/observe"

import { createAgentPointer } from "@/components/ui/agent-pointer"
import { createApprovals } from "@/components/ui/approval"

export const askPermissionModes = {
  every: "Every change",
  risky: "Only risky ones",
  never: "Never (this session)",
} as const
export type AskPermissionMode = keyof typeof askPermissionModes
export type AskPermission = { mode: AskPermissionMode; all: boolean }

export const pointer = createAgentPointer({
  resolveTarget(step) {
    if (!step.confirm || typeof document === "undefined") return
    const matching = [...document.querySelectorAll("[data-agent-confirm]")].filter((element) =>
      element.getAttribute("data-agent-confirm") === step.confirm &&
      (element.checkVisibility?.({ visibilityProperty: true }) ?? true),
    )
    if (matching.length === 1) return matching[0]
  },
})
export const approvals = createApprovals({
  describe(step) {
    const value = step.args[0]
    if (step.confirm === "Changes the Backroom motion speed" && typeof value === "number") return { title: `Sets Backroom motion speed to ${value}×` }
    if (step.confirm === "Changes the Backroom motion style" && typeof value === "string") return { title: `Sets the Backroom motion style to ${value}` }
    return {}
  },
})
export const currentAsk = () => approvals.pending()[0]
export const subscribeAsk = approvals.subscribe

// UI SDK's action dispatcher inherits the active interaction's source, including a Button's press.
export function currentAgentSource(): ChangeSource {
  let source: ChangeSource = "programmatic"
  dispatch({ options: () => ({ onReadSource: (_: null, details: { source: ChangeSource }) => { source = details.source } }) }, "onReadSource", null, { reason: "press" })
  return source
}

let storeVersion = 0
let askSignal: AbortSignal | undefined
let askPermission: AskPermission | undefined
let webMcpActing = false
let permission: { signal: AbortSignal; mark: Element | undefined; text: string; version: number } | undefined

export function checkStoreWrite(source: ChangeSource, action: string) {
  // The dashboard period is a filter. All other reducer writes require a marked, approved step.
  if (source === "agent" && action !== "period/set" && (
    !permission || permission.signal.aborted || permission.version !== storeVersion ||
    (permission.mark && (!permission.mark.isConnected || permission.mark.getAttribute("data-agent-confirm") !== permission.text))
  )) throw new Error("This change requires approval from the person.")
  storeVersion++
  if (source === "agent" && permission) permission.version = storeVersion
  return { ask: source === "agent" && askSignal !== undefined, confirmation: permission?.text }
}

function anchorFor(step: AgentAction) {
  try {
    return elementOf(step.ref)
  } catch {
    return undefined
  }
}

export function isRiskyChange(step: AgentAction) {
  const text = step.confirm ?? ""
  return /^(Refunds|Cancels|Deletes|Removes)\b|^Changes (?:.+’s role to |the store's plan to )|^Signs .+ out of /.test(text) ||
    !!anchorFor(step)?.closest("[data-data-table-bulk]")
}

export function taskCanApproveAll(request: NonNullable<ReturnType<typeof currentAsk>>) {
  return !!askPermission && currentAsk() === request
}

export function approveAskTask(request: NonNullable<ReturnType<typeof currentAsk>>) {
  if (!askPermission || !taskCanApproveAll(request)) return
  askPermission.all = true
  request.approve()
}

const wrapped = pointer.wrapAllow({
  approvals: {
    ...approvals,
    allow(step, context) {
      if (askPermission && (askPermission.all || askPermission.mode === "never" ||
        (askPermission.mode === "risky" && !isRiskyChange(step)))) return true
      return approvals.allow(step, context)
    },
  },
  authorize(step) {
    const anchor = anchorFor(step)
    return !anchor?.closest("[data-agent-hidden]") && (step.action !== "submit" || step.confirm !== undefined)
  },
})

const allow: NonNullable<NonNullable<Parameters<typeof createAgent>[0]>["allow"]> = async (step, context) => {
  permission = undefined
  const version = storeVersion
  const anchor = anchorFor(step)
  const confirm = step.confirm
  const candidate = anchor?.closest("[data-agent-confirm]")
  const mark = candidate?.getAttribute("data-agent-confirm") === confirm ? candidate : undefined
  if (!await wrapped(step, context)) return false
  if (confirm !== undefined) {
    if (version !== storeVersion || (mark && (!mark.isConnected || mark.getAttribute("data-agent-confirm") !== confirm))) return false
    permission = { signal: context.signal, mark: mark ?? undefined, text: confirm, version }
  }
  return true
}

type Agent = ReturnType<typeof createAgent>

declare global {
  interface Window {
    __kfAgent?: Agent
  }
}

let agent: Agent | null = null
let unregister: (() => void) | null = null

/** Start before the first render so the bridge hears components as they are created. */
export function startAgent(): Agent | null {
  if (typeof window === "undefined") return null
  agent ??= createAgent({ allow })
  window.__kfAgent = agent
  const bridge = agent
  unregister ??= registerTools({
    ...bridge,
    async act(input, options) {
      if (askSignal || webMcpActing) return { ok: false, appeared: [], values: {}, steps: [], error: { step: 0, message: "Another action is already running." } }
      webMcpActing = true
      try {
        return await bridge.act(input, options)
      } finally {
        webMcpActing = false
      }
    },
  }, { allow: () => askSignal === undefined })
  return agent
}

/** The installed pointer forwards its own signal to act. Combine it with Stop's turn signal. */
export function runAskSteps(bridge: Agent, input: Parameters<Agent["act"]>[0], signal: AbortSignal, grant: AskPermission) {
  return pointer.run({
    snapshot: bridge.snapshot,
    subscribe: bridge.subscribe,
    async act(steps, options) {
      if (webMcpActing) throw new Error("Another action is already running.")
      const linked = AbortSignal.any(options?.signal ? [signal, options.signal] : [signal])
      askSignal = linked
      askPermission = grant
      try {
        return await bridge.act(steps, { signal: linked })
      } finally {
        askSignal = undefined
        askPermission = undefined
      }
    },
  }, input)
}
