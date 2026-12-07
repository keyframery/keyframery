/* One UI SDK bridge and approval policy for Frontdesk and WebMCP. */
import { dispatch, type ChangeSource } from "@ui-sdk/core"
import { createAgent, type AgentAction } from "@ui-sdk/svelte/agent"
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
        (askPermission.mode === "risky" && !isRiskyChange(step)))) return true
      return approvals.allow(step, context)
    },
  },
  authorize(step) {
    return isFrontdeskRef(step.ref) && (step.action !== "submit" || step.confirm !== undefined)
  },
})

const allow: NonNullable<NonNullable<Parameters<typeof createAgent>[0]>["allow"]> = async (step, context) => {
  if (context.signal.aborted) return false
  permission = undefined
  const version = storeVersion
  const anchor = anchorFor(step)
  const confirm = step.confirm
  const candidate = anchor?.closest("[data-agent-confirm]")
  const mark = candidate?.getAttribute("data-agent-confirm") === confirm ? candidate : undefined
  if (!await wrapped(step, context) || context.signal.aborted) return false
  if (confirm !== undefined) {
    if (version !== storeVersion || (mark && (!mark.isConnected || mark.getAttribute("data-agent-confirm") !== confirm))) return false
    permission = { signal: context.signal, mark: mark ?? undefined, text: confirm, version }
  }
  return true
}

type Agent = ReturnType<typeof createAgent>
type ActInput = Parameters<Agent["act"]>[0]
type QueryInput = Parameters<Agent["query"]>[0]
type WebTool = Agent["tools"][number] & {
  annotations: { readOnlyHint: boolean; untrustedContentHint: boolean; consequentialHint: boolean }
  execute(input: unknown, context?: { signal?: AbortSignal }): Promise<unknown>
}

declare global {
  interface Window {
    __kfAgent?: Agent
  }
}

const cancelledQuery = { error: "The Frontdesk call was cancelled." }
const cancelledAct = { ok: false, steps: [], appeared: [], values: {}, error: { step: 0, message: cancelledQuery.error } }

function createBridge() {
  const lifetime = new AbortController()
  const lifetimeSignal = lifetime.signal
  const withLifetime = (caller?: AbortSignal) => caller ? AbortSignal.any([lifetimeSignal, caller]) : lifetimeSignal
  let runningSignal: AbortSignal | undefined
  let queue: Promise<void> = Promise.resolve()
  const sdk = createAgent({
    allow(step, { signal }) {
      return allow(step, { signal: AbortSignal.any([signal, runningSignal ?? lifetimeSignal]) })
    },
  })

  // Only the active Ask call supplies an Ask grant. Waiting calls can cancel
  // without entering the SDK queue or observing the next Frontdesk mount.
  function inTurn<T>(signal: AbortSignal, cancelled: T, run: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const stop = () => resolve(cancelled)
      if (signal.aborted) return stop()
      signal.addEventListener("abort", stop, { once: true })
      queue = queue.then(async () => {
        signal.removeEventListener("abort", stop)
        if (signal.aborted) return
        runningSignal = signal
        try {
          resolve(await run())
        } finally {
          runningSignal = undefined
        }
      }).catch(reject)
    })
  }

  function act(input: ActInput, caller?: AbortSignal, grant?: AskPermission): ReturnType<Agent["act"]> {
    const signal = withLifetime(caller)
    return inTurn(signal, cancelledAct, async () => {
      if (grant) {
        askSignal = signal
        askPermission = grant
      }
      try {
        const result = await sdk.act(input, { signal })
        return lifetimeSignal.aborted ? cancelledAct : result
      } finally {
        if (askSignal === signal) {
          askSignal = undefined
          askPermission = undefined
        }
      }
    })
  }

  function query(input: QueryInput, caller?: AbortSignal): ReturnType<Agent["query"]> {
    const signal = withLifetime(caller)
    return inTurn(signal, cancelledQuery, async () => {
      const result = await sdk.query(input)
      return signal.aborted ? cancelledQuery : result
    })
  }

  const agent: Agent = {
    ...sdk,
    act: (input, options) => act(input, options?.signal),
    query,
    snapshot: () => lifetimeSignal.aborted ? [] : sdk.snapshot(),
  }

  // UI SDK's WebMCP registration signal only unregisters tools. Reuse the SDK
  // tool definitions and attach the mount signal to each invocation as well.
  const context = (document as Document & {
    modelContext?: { registerTool(tool: WebTool, options: { signal: AbortSignal }): Promise<void> }
  }).modelContext
  for (const tool of sdk.tools) {
    const description = tool.name === "query"
      ? "Finds components on the current page by text, list name or kind. List items can be paged with from."
      : tool.name === "snapshot"
        ? "Lists the components on the current page, their labels, values, actions and confirmation requirements."
        : tool.description
    context?.registerTool({
      ...tool,
      description,
      annotations: {
        readOnlyHint: tool.name === "snapshot", untrustedContentHint: true, consequentialHint: tool.name === "act",
      },
      async execute(input, { signal } = {}) {
        try {
          if (tool.name === "act") return await act(input as ActInput, signal)
          if (tool.name === "query") {
            if (signal?.aborted || lifetimeSignal.aborted) return cancelledQuery
            // The public SDK query has no signal for restoring sections during traversal.
            const request = input as QueryInput
            if (request?.closed) return { error: "Frontdesk WebMCP queries can read the current view. Use snapshot to list its controls." }
            return await query(request, signal)
          }
          return signal?.aborted || lifetimeSignal.aborted ? cancelledQuery : agent.snapshot()
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          return tool.name === "act" ? { ok: false, error: { step: 0, message } } : { error: message }
        }
      },
    }, { signal: lifetimeSignal }).catch(() => undefined)
  }
  return { agent, act, lifetime }
}

let bridge: ReturnType<typeof createBridge> | null = null
let mounts = 0

/** Start before the first render so the bridge hears components as they are created. */
export function startAgent(): Agent | null {
  if (typeof window === "undefined") return null
  mounts += 1
  bridge ??= createBridge()
  window.__kfAgent = bridge.agent
  return bridge.agent
}

/** Ask shares the mounted bridge without registering another Frontdesk mount. */
export function getAgent(): Agent | null {
  return bridge?.agent ?? null
}

/** The last Frontdesk to unmount takes its WebMCP tools away again. */
export function stopAgent() {
  if (mounts === 0 || --mounts > 0) return
  const stopped = bridge
  bridge = null
  stopped?.lifetime.abort()
  permission = undefined
  askSignal = undefined
  askPermission = undefined
  for (const request of approvals.pending()) request.deny()
  if (window.__kfAgent === stopped?.agent) delete window.__kfAgent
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
    if (askScroll === scroll) askScroll = undefined
    scroll.restore()
  }
}

/** The installed pointer forwards its own signal to act. Combine it with Stop's turn signal. */
export function runAskSteps(agent: Agent, input: ActInput, signal: AbortSignal, grant: AskPermission) {
  return pointer.run({
    snapshot: agent.snapshot,
    subscribe: agent.subscribe,
    act(steps, options) {
      const linked = options?.signal ? AbortSignal.any([signal, options.signal]) : signal
      return bridge?.agent === agent ? bridge.act(steps, linked, grant) : agent.act(steps, { signal: linked })
    },
  }, input)
}
