/* One UI SDK bridge and approval policy for Frontdesk and WebMCP. */
import { dispatch, type ChangeSource } from "@ui-sdk/core"
import { createAgent, registerTools, type AgentAction } from "@ui-sdk/svelte/agent"
import { elementOf } from "@ui-sdk/svelte/observe"

import { createAgentPointer } from "$lib/components/keyframery/agent-pointer"
import { createApprovals } from "$lib/components/keyframery/approval"

import { askConfig, type AskPermissionMode, type AskRiskyAction } from "./ask-config"
import { trackAskScroll } from "./ask-scroll"

export type AskPermission = { mode: AskPermissionMode; all: boolean }

let askScroll: ReturnType<typeof trackAskScroll> | undefined

export const pointer = createAgentPointer({
  resolveTarget(step) {
    if (typeof document === "undefined") return
    const matching = step.confirm ? [...document.querySelectorAll("[data-agent-confirm]")].filter((element) =>
      element.closest("[data-frontdesk]") && !element.closest("[data-agent-hidden]") &&
      element.getAttribute("data-agent-confirm") === step.confirm &&
      (element.checkVisibility?.({ visibilityProperty: true }) ?? true),
    ) : []
    const marked = matching.length === 1 ? matching[0] : undefined
    const target = marked ?? (askSignal && askScroll ? anchorFor(step) : undefined)
    if (askSignal && target) askScroll?.target(target)
    return marked
  },
})
export const approvals = createApprovals()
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
const grantedWithoutCard = new WeakSet<AgentAction>()
let permission: { signal: AbortSignal; mark: Element | undefined; text: string; version: number } | undefined

const unmarkedWrites = new Set(["period/set", "appearance/set", "notifications/read", "article/vote"])

export function isAskAgentChange() {
  return !!askSignal && currentAgentSource() === "agent"
}

export function checkStoreWrite(source: ChangeSource, action: string) {
  if (source === "agent" && !unmarkedWrites.has(action) && (
    !permission || permission.signal.aborted || permission.version !== storeVersion ||
    (permission.mark && (!permission.mark.isConnected || permission.mark.getAttribute("data-agent-confirm") !== permission.text))
  )) throw new Error("This change requires approval from the person.")
  storeVersion++
  if (source === "agent" && permission) permission.version = storeVersion
  return { ask: source === "agent" && askSignal !== undefined, confirmation: permission?.text }
}

function anchorFor(step: Pick<AgentAction, "ref">) {
  try {
    return elementOf(step.ref)
  } catch {
    return undefined
  }
}

export function isFrontdeskRef(ref: string) {
  const anchor = anchorFor({ ref })
  return !!anchor?.closest("[data-frontdesk]") && !anchor.closest("[data-agent-hidden]")
}

const riskPatterns: Record<Exclude<AskRiskyAction, "bulk">, RegExp> = {
  refund: /^Refunds\b/,
  cancel: /^(?:Cancels|Voids)\b/,
  delete: /^(?:Deletes|Archives|Revokes|Merges)\b/,
  remove: /^(?:Removes|Disconnects)\b/,
  "role-change": /^Changes .+[’']s role to /,
  "plan-change": /^Changes the (?:workspace|store(?:'s)?) plan to /,
  "sign-out": /^Signs .*out\b/,
  sensitive: /^(?:Changes .+ password|Disables two-step|Enables two-step|Creates API key|Copies .+ API key|Exports .+ data)\b/i,
}

export function isRiskyChange(step: AgentAction) {
  return askConfig.riskyActions.some((action) => action === "bulk"
    ? !!anchorFor(step)?.closest("[data-data-table-bulk]")
    : riskPatterns[action].test(step.confirm ?? ""))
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
        (askPermission.mode === "risky" && !isRiskyChange(step)))) {
        if (step.confirm !== undefined) grantedWithoutCard.add(step)
        return true
      }
      return approvals.allow(step, context)
    },
  },
  authorize(step) {
    return isFrontdeskRef(step.ref) && (step.action !== "submit" || step.confirm !== undefined)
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
let mounts = 0

/** Start before the first render so the bridge hears components as they are created. */
export function startAgent(): Agent | null {
  if (typeof window === "undefined") return null
  mounts += 1
  agent ??= createAgent({ allow })
  window.__kfAgent = agent
  // WebMCP applies its caller filter after the bridge policy. A grant made
  // during a concurrent Ask act must never authorize a WebMCP step.
  unregister ??= registerTools(agent, { allow: (step) => askSignal === undefined && !grantedWithoutCard.has(step) })
  return agent
}

/** Ask shares the mounted bridge without registering another Frontdesk mount. */
export function getAgent(): Agent | null {
  return mounts > 0 ? agent : null
}

/** The last Frontdesk to unmount takes its WebMCP tools away again. */
export function stopAgent() {
  if (mounts === 0 || --mounts > 0) return
  for (const request of approvals.pending()) request.deny()
  unregister?.()
  unregister = null
  if (window.__kfAgent === agent) delete window.__kfAgent
}

/** Keep the starting horizontal position across all tool calls in one turn. */
export async function runAskPointerTask(work: () => Promise<void>) {
  const scroll = trackAskScroll()
  askScroll = scroll
  pointer.resume()
  pointer.reset()
  try {
    await pointer.session(work)
  } finally {
    askScroll = undefined
    scroll.restore()
  }
}

/** The installed pointer forwards its own signal to act. Combine it with Stop's turn signal. */
export function runAskSteps(bridge: Agent, input: Parameters<Agent["act"]>[0], signal: AbortSignal, grant: AskPermission) {
  return pointer.run({
    snapshot: bridge.snapshot,
    subscribe: bridge.subscribe,
    async act(steps, options) {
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
