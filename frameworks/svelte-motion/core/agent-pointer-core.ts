import { definePrimitive } from "@ui-sdk/core"
import { observe, type ObservedChange } from "@ui-sdk/core/observe"
import type { AgentAction, AgentStep, createAgent } from "@ui-sdk/core/agent"

import type { Allow, ApprovalRequest, Approvals } from "$lib/components/keyframery/core/approval-core"
import { defaultTarget, matchesAction, matchesStepAction, plannedRef, previewPosition, privateValue, revealProbe, scrollToTarget, visible } from "$lib/components/keyframery/core/agent-pointer-target-core"

type Bridge = ReturnType<typeof createAgent>
type RunInput = Parameters<Bridge["act"]>[0]
type RunResult = Awaited<ReturnType<Bridge["act"]>>
type Phase = "idle" | "travel" | "preview" | "press" | "approval" | "changed" | "working" | "done" | "failed" | "denied" | "taken-over"

export type AgentPointerOptions = {
  /** Resolve the control inside a component. Returning undefined uses UI SDK's anchor and ARIA ownership. */
  resolveTarget?: (action: AgentAction) => Element | undefined
  /** Opt in to a visual preview of a non-secret setValue step. */
  previewValue?: (action: AgentAction) => string | undefined
}

type Frame = { x: number; y: number; startX: number; startY: number; left: number; top: number; width: number; height: number; flip: boolean }
type PanelPosition = { x: number; y: number; above: boolean }
type PointerState = {
  phase: Phase
  message: string
  announcement: string
  active: boolean
  canTakeOver: boolean
  held: boolean
  frame: Frame | null
  panel: PanelPosition | null
  layer: Element | null
  reduced: boolean
  preview: string
  previewAt: ReturnType<typeof previewPosition>
  request: ApprovalRequest | undefined
}

const idle: PointerState = {
  phase: "idle", message: "", announcement: "", active: false, canTakeOver: false, held: false,
  frame: null, panel: null, layer: null, reduced: false, preview: "", previewAt: null, request: undefined,
}

export type AgentPointerController = {
  wrapAllow(options?: { authorize?: Allow; approvals?: Approvals }): Allow
  run(bridge: Pick<Bridge, "act" | "snapshot" | "subscribe">, input: RunInput): Promise<RunResult>
  /** Keep the controls available across tool calls within one model turn. */
  session<T>(work: () => T | Promise<T>): Promise<T>
  takeOver(): void
  /** Give the agent permission to run again after Take over. */
  resume(): void
  reset(): void
  /** Mount the controller and abort its work when the view unmounts. */
  attach(element: HTMLElement, listener: (state: PointerState) => void, label?: () => string): () => void
}

const activeDocuments = new WeakMap<Document, AbortController>()
const takeoverError = "The person took over. Stop acting and ask them before continuing."
const takeoverMessage = "You took over. Changes so far are kept."
const deniedMessage = "You said no. Earlier changes are kept."
const takeOverGrace = 4000
const feedbackDelay = 380

type Outcome = { phase: "done" | "failed" | "denied"; message: string }

function stepWords(action: string, label = "", component = "", setting?: unknown): [string, string] {
  const choices = ["select", "native-select", "combobox", "listbox", "radio-group", "autocomplete"]
  switch (action) {
    case "press": case "click": return ["Pressing", "press"]
    case "submit": return ["Submitting", "submit"]
    case "setChecked": return setting === false ? ["Turning off", "turn off"] : ["Turning on", "turn on"]
    case "setValue":
      if (label.toLowerCase() === "plan" || choices.includes(component)) return ["Choosing", "choose"]
      if (["input", "textarea"].includes(component)) return ["Entering", "enter"]
      return ["Updating", "update"]
    case "open": case "setOpen": case "reveal": return setting === false ? ["Closing", "close"] : ["Opening", "open"]
    case "close": return ["Closing", "close"]
    case "reset": return ["Resetting", "reset"]
    default: return ["Working on", "complete the step for"]
  }
}

const stepLabel = (label: string | undefined, verb: string) =>
  label && label.toLowerCase() === "plan" && ["Choosing", "choose"].includes(verb) ? "a plan" : label || "this control"

function stepMessage(action: AgentAction) {
  const [verb] = stepWords(action.action, action.label, action.component, action.args[0])
  return `${verb} ${stepLabel(action.label, verb)}`
}

function failure(message: string): RunResult {
  return { ok: false, appeared: [], values: {}, steps: [], error: { step: 0, message } }
}

/** Wait for a feedback beat or approval. Cancel the wait immediately when the step ends. */
function abortable<T>(signal: AbortSignal, work: () => T | Promise<T>, cancelled: T): Promise<T> {
  if (signal.aborted) return Promise.resolve(cancelled)
  return new Promise<T>((resolve, reject) => {
    const abort = () => resolve(cancelled)
    signal.addEventListener("abort", abort, { once: true })
    Promise.resolve().then(() => signal.aborted ? cancelled : work()).then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", abort))
  })
}

function beat(ms: number, signal: AbortSignal) {
  if (!ms || signal.aborted) return Promise.resolve()
  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      signal.removeEventListener("abort", finish)
      resolve()
    }
    const timer = setTimeout(finish, ms)
    signal.addEventListener("abort", finish, { once: true })
  })
}

/* Native WebMCP has no call-level lifecycle in beta.17. Present its visible interactions. */
function externalMutation(action: AgentAction) {
  return ["press", "submit", "reset", "setChecked"].includes(action.action) ||
    (action.action === "setValue" && ["input", "textarea", "select", "native-select"].includes(action.component))
}

export function makeAgentPointer(elementOf: (ref: string) => HTMLElement | undefined | null, options: AgentPointerOptions = {}): AgentPointerController {
  let state = idle
  let root: HTMLElement | undefined
  let label = () => "Claude"
  let measure: (() => void) | undefined
  let watched: { action: AgentAction; changedAt: number } | undefined
  let sessions = 0
  let outcome: Outcome | undefined
  let settlement: ReturnType<typeof setTimeout> | undefined
  let grace: ReturnType<typeof setTimeout> | undefined
  let stepNotice: ReturnType<typeof setTimeout> | undefined
  let lastStepNotice = -Infinity
  type Gate = { action: AgentAction; index: number; opened: boolean; approved: boolean; held: unknown }
  type Run = {
    abort: AbortController
    steps: { step: AgentStep; ref: string | undefined }[]
    consumed: Set<number>
    values: Map<string, unknown>
    gate?: Gate
    declined?: boolean
  }
  let run: Run | undefined
  let external: { release: () => void; settle: () => void; settling: boolean } | undefined
  const listeners = new Set<(state: PointerState) => void>()

  function update(patch: Partial<PointerState>) {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener(state))
  }

  function clearTarget() {
    measure?.()
    measure = undefined
    watched = undefined
    clearTimeout(stepNotice)
  }

  function modal(doc = root?.ownerDocument) {
    return doc ? [...doc.querySelectorAll("dialog:modal")].at(-1) ?? null : null
  }

  function hiddenMutation({ target }: MutationRecord) {
    return (target instanceof Element ? target : target.parentElement)?.closest("[data-agent-pointer-chrome]")
  }

  function attach(element: HTMLElement, listener: (state: PointerState) => void, name = () => "Claude") {
    root = element
    label = name
    listeners.add(listener)
    listener(state)
    const doc = element.ownerDocument
    const layers = new doc.defaultView!.MutationObserver((records) => {
      if (watched || (!state.canTakeOver && !state.held) || records.every(hiddenMutation)) return
      const layer = modal(doc)
      if (layer !== state.layer) update({ layer })
    })
    layers.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] })
    return () => {
      layers.disconnect()
      listeners.delete(listener)
      if (root !== element) return
      root = undefined
      run?.abort.abort()
      external?.release()
      clearTarget()
      clearTimeout(settlement)
      clearTimeout(grace)
      outcome = undefined
      state = state.held ? { ...idle, held: true, phase: "taken-over", message: takeoverMessage } : idle
    }
  }

  function anchorOf(action: AgentAction) {
    try { return elementOf(action.ref) } catch { return undefined }
  }

  function track(action: AgentAction, doc: Document) {
    const win = doc.defaultView!
    const scope = root?.closest<HTMLElement>("[data-agent-pointer-scope]") ?? null
    const start = root?.getBoundingClientRect()
    const startX = state.frame?.x ?? (start ? Math.max(16, Math.min(start.left + 12, win.innerWidth - 24)) : 16)
    const startY = state.frame?.y ?? (start ? Math.max(16, Math.min(start.top + 10, win.innerHeight - 24)) : 16)
    const media = win.matchMedia("(prefers-reduced-motion: reduce)")
    let target: Element | undefined
    const sizes = new win.ResizeObserver(() => refresh())
    function refresh(scroll = false) {
      const custom = options.resolveTarget?.(action)
      const next = visible(custom, doc) ? custom : defaultTarget(action, anchorOf(action), doc)
      if (next !== target) {
        sizes.disconnect()
        if (next) sizes.observe(next)
        target = next
      }
      if (scroll && next) scrollToTarget(next, scope)
      const rect = next?.getBoundingClientRect()
      const frame = rect && rect.right > 0 && rect.bottom > 0 && rect.left < win.innerWidth && rect.top < win.innerHeight
        ? {
            startX, startY,
            x: Math.max(12, Math.min(rect.left + Math.min(rect.width / 2, 18), win.innerWidth - 12)),
            y: Math.max(12, Math.min(rect.top + rect.height / 2, win.innerHeight - 12)),
            left: Math.max(0, rect.left), top: Math.max(0, rect.top),
            width: Math.min(rect.right, win.innerWidth) - Math.max(0, rect.left),
            height: Math.min(rect.bottom, win.innerHeight) - Math.max(0, rect.top),
            flip: rect.left > win.innerWidth - 165,
          } : null
      const layer = next?.closest("dialog:modal") ?? modal(doc)
      const anchor = frame ? layer?.getBoundingClientRect() ?? rect : undefined
      const panelWidth = Math.min(344, win.innerWidth - 24)
      const panelTop = (anchor?.bottom ?? 0) + (layer ? 12 : 34)
      const belowSpace = win.innerHeight - panelTop - 12
      const aboveSpace = (anchor?.top ?? 0) - 24
      const cardSpace = 212
      const above = belowSpace < cardSpace && aboveSpace > belowSpace
      const panel = anchor && (!layer || Math.max(aboveSpace, belowSpace) >= cardSpace) ? {
        x: Math.max(12, Math.min(layer ? anchor.left + (anchor.width - panelWidth) / 2 : anchor.left, win.innerWidth - panelWidth - 12)),
        y: above ? anchor.top - 12 : panelTop,
        above,
      } : null
      const safePreview = next && !privateValue(action, anchorOf(action), next) ? state.preview : ""
      const previewAt = frame && next && safePreview ? previewPosition(next) : null
      if (JSON.stringify(frame) !== JSON.stringify(state.frame) || JSON.stringify(panel) !== JSON.stringify(state.panel) || layer !== state.layer ||
          state.reduced !== media.matches || safePreview !== state.preview || JSON.stringify(previewAt) !== JSON.stringify(state.previewAt)) {
        update({ frame, panel, layer, reduced: media.matches, preview: safePreview, previewAt })
      }
      return frame ? next : undefined
    }
    const onGeometry = () => refresh()
    const mutations = new win.MutationObserver((records) => {
      if (records.some((record) => !hiddenMutation(record))) refresh()
    })
    mutations.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "open", "inert", "hidden", "aria-hidden", "aria-controls", "aria-owns", "data-agent-secret", "type", "autocomplete"] })
    doc.addEventListener("scroll", onGeometry, true)
    win.addEventListener("resize", onGeometry)
    media.addEventListener("change", onGeometry)
    measure = () => {
      sizes.disconnect()
      mutations.disconnect()
      doc.removeEventListener("scroll", onGeometry, true)
      win.removeEventListener("resize", onGeometry)
      media.removeEventListener("change", onGeometry)
    }
    return refresh
  }

  function speed() {
    if (state.reduced || !root) return 0
    const multiplier = Number.parseFloat(root.ownerDocument.defaultView!.getComputedStyle(root).getPropertyValue("--kf-speed"))
    return Number.isFinite(multiplier) ? Math.max(0, multiplier) : 1
  }

  function highlight(change: ObservedChange) {
    if (change.key === "value") run?.values.set(change.ref, change.value)
    if (change.source !== "agent" || run?.abort.signal.aborted) return
    const gate = run?.gate
    if (gate?.action.ref === change.ref) {
      // listItems opens and closes a popup between the original and converted gate calls.
      if (gate.action.action === "setValue" && change.key === "open") {
        if (change.value === true) gate.opened = true
        return
      }
      gate.opened = false
    }
    if (change.ref !== watched?.action.ref) return
    watched.changedAt = Date.now()
    update({ phase: "changed", preview: "", previewAt: null })
  }

  function externalLease(doc: Document, signal: AbortSignal) {
    const abort = new AbortController()
    const stop = observe(highlight)
    const lease = {
      signal: abort.signal,
      settling: false,
      release() {
        if (external !== lease) return
        external = undefined
        abort.abort()
        stop()
        signal.removeEventListener("abort", lease.release)
        if (activeDocuments.get(doc) === abort) activeDocuments.delete(doc)
        clearTarget()
        if (root) update(idle)
      },
      settle() {
        lease.settling = true
        void beat(450 * speed(), abort.signal).then(lease.release)
      },
    }
    activeDocuments.set(doc, abort)
    external = lease
    signal.addEventListener("abort", lease.release, { once: true })
    return lease
  }

  function wrapAllow({ authorize, approvals }: { authorize?: Allow; approvals?: Approvals } = {}): Allow {
    return async (action, context) => {
      const bridgeSignal = context.signal
      if (state.held) throw new Error(takeoverError)
      if (bridgeSignal.aborted || run?.abort.signal.aborted) return false
      if (authorize && !await abortable(bridgeSignal, () => authorize(action, context), false)) {
        if (!bridgeSignal.aborted && action.confirm !== undefined) throw new Error(`The app refused ${action.action} on ${action.ref}.`)
        return false
      }
      if (state.held) throw new Error(takeoverError)
      if (run?.abort.signal.aborted || bridgeSignal.aborted) return false

      const doc = root?.ownerDocument
      const anchor = anchorOf(action)
      // A dialog can request the same press to reveal its contents, then request it again with
      // the button's confirm marker. Let the reveal happen without showing an arrival.
      const probingDialog = ["dialog", "alert-dialog"].includes(action.component) && action.action === "press" &&
        typeof action.args[0] === "string" && action.confirm === undefined && anchor?.getAttribute("aria-expanded") === "false"
      const plan = run
      const previous = plan?.gate
      const continuation = previous?.opened && previous.action.ref === action.ref && previous.action.action === action.action &&
        // A selection already held can finish after the first ask without emitting a value change.
        JSON.stringify(previous.action.args[0]) !== JSON.stringify(previous.held) &&
        (previous.action.confirm !== action.confirm || JSON.stringify(previous.action.args) !== JSON.stringify(action.args))
      let index = -1
      if (plan && !probingDialog) {
        const available = ({ step }: typeof plan.steps[number], i: number) => !plan.consumed.has(i) &&
          typeof step?.ref === "string" && matchesStepAction(step.action, action.action)
        index = continuation ? previous.index : plan.steps.findIndex((item, i) => available(item, i) && item.ref === action.ref)
        if (!continuation && index < 0) {
          index = plan.steps.findIndex((item, i) => available(item, i) && matchesAction(action, item.step.ref.split(">").at(-1)!))
        }
      }
      const marked = action.confirm !== undefined
      const mutation = !probingDialog && (index >= 0 || !!plan && !revealProbe(action))
      if (external?.settling) external.release()
      const native = doc && !run && !activeDocuments.has(doc) && !probingDialog && (marked || externalMutation(action))
        ? externalLease(doc, bridgeSignal) : undefined
      const signal = native?.signal ?? bridgeSignal
      const present = !!doc && (!!native || mutation || marked)
      const message = stepMessage(action)
      const approved = !!continuation && previous.approved && previous.action.confirm === action.confirm
      if (plan && (mutation || marked)) {
        if (index >= 0) plan.consumed.add(index)
        plan.gate = { action, index, opened: false, approved, held: plan.values.get(action.ref) }
      }

      if (present && !continuation) {
        if (watched?.changedAt) await beat(Math.max(0, 250 * speed() - (Date.now() - watched.changedAt)), signal)
        if (signal.aborted || run?.abort.signal.aborted) return false
        clearTarget()
        update({ active: true, phase: "travel", preview: "", previewAt: null, request: undefined, message })
      }

      try {
        if (present && continuation) {
          clearTarget()
          update({ phase: "working", message })
        }
        const refresh = present ? track(action, doc) : undefined
        if (present) watched = { action, changedAt: 0 }
        let target = refresh?.(!continuation)
        if (present && !continuation) {
          if (!target) update({ phase: "working", message: `${message}. No visible target.` })
          if (Date.now() - lastStepNotice >= 1200) {
            stepNotice = setTimeout(() => {
              lastStepNotice = Date.now()
              update({ announcement: message })
            }, 180)
          }
          if (target) {
            await beat(500 * speed(), signal)
            target = refresh?.()
            if (!target && !signal.aborted) update({ phase: "working", message: `${message}. No visible target.` })
          }
        }
        if (signal.aborted || run?.abort.signal.aborted) return false

        const sensitive = privateValue(action, anchor, target) || (action.action === "setValue" && !target && !anchor)
        // Mask the value while keeping the action distinct from a clear.
        const approvalAction = sensitive && action.action === "setValue" && action.args[0] !== undefined
          ? { ...action, args: ["••••"] }
          : action
        if (!approved && approvals && (present || !doc)) {
          const before = new Set(approvals.pending().map((request) => request.id))
          let requested = false
          const stop = approvals.subscribe(() => {
            const request = approvals.pending().find((item) => item.step === approvalAction && !before.has(item.id))
            if (!request) return
            if (requested) return
            requested = true
            clearTimeout(stepNotice)
            const message = `Needs your OK: ${action.confirm || stepLabel(action.label, "")}`
            if (present) update({ phase: "approval", request, message, announcement: message })
          })
          try {
            if (!await abortable(signal, () => approvals.allow(approvalAction, { signal }), false)) {
              if (requested && !signal.aborted && !plan?.abort.signal.aborted) {
                if (plan) plan.declined = true
                else if (present) update({ phase: "denied", message: deniedMessage, announcement: deniedMessage })
              }
              return false
            }
            if (requested && plan?.gate?.action === action) plan.gate.approved = true
          } finally {
            stop()
            if (present && state.request) update({ request: undefined, ...(state.phase === "approval" ? { phase: "working", message } : {}) })
          }
        } else if (!approvals && marked) {
          throw new Error("Needs a person: no approval handler is configured.")
        }

        target = refresh?.()
        if (present && target && action.action === "setValue" && !sensitive && !privateValue(action, anchorOf(action), target)) {
          const value = options.previewValue?.(action)
          const previewAt = value && !value.includes("[redacted]") ? previewPosition(target) : null
          if (value && previewAt) {
            update({ phase: "preview", preview: value, previewAt })
            await beat(370 * speed(), signal)
          }
        }
        if (signal.aborted || run?.abort.signal.aborted) return false
        if (present && (action.action === "press" || action.action === "submit")) {
          update({ phase: "press" })
          if (target) await beat(130 * speed(), signal)
        }
        return !signal.aborted && !run?.abort.signal.aborted
      } finally {
        native?.settle()
      }
    }
  }

  function announceOutcome(next: Outcome) {
    update({ ...next, announcement: next.message })
  }

  function settle() {
    if (!root || run || state.held || !outcome) return
    clearTimeout(settlement)
    const next = outcome
    if (next.phase === "denied") {
      announceOutcome(next)
    } else if (next.phase === "failed" || !sessions) {
      settlement = setTimeout(() => announceOutcome(next), feedbackDelay)
    }
    if (!sessions) {
      clearTimeout(grace)
      grace = setTimeout(() => {
        lastStepNotice = -Infinity
        update({ active: false, canTakeOver: false, layer: null })
      }, takeOverGrace)
    }
  }

  async function session<T>(work: () => T | Promise<T>): Promise<T> {
    if (!sessions) {
      outcome = undefined
      clearTimeout(grace)
      clearTimeout(settlement)
      lastStepNotice = -Infinity
      // Drop a previous turn's grace period if this turn hasn't acted yet.
      if (!run && !external && !state.held) update(idle)
    }
    sessions += 1
    try {
      return await work()
    } finally {
      sessions -= 1
      if (!sessions) settle()
    }
  }

  async function start(bridge: Pick<Bridge, "act" | "snapshot" | "subscribe">, input: RunInput): Promise<RunResult> {
    if (state.held) return failure(takeoverError)
    const doc = root?.ownerDocument ?? (typeof document === "undefined" ? undefined : document)
    if (!doc) return failure("Agent Pointer is available in the browser.")
    if (external?.settling) external.release()
    if (activeDocuments.has(doc)) return failure("An agent run is already active.")
    const steps = Array.isArray(input?.steps) ? input.steps : []
    const snapshot = steps.length ? bridge.snapshot() : []
    const abort = new AbortController()
    activeDocuments.set(doc, abort)
    const plan: Run = {
      abort,
      steps: steps.map((step) => ({ step, ref: plannedRef(step, snapshot) })),
      consumed: new Set(),
      values: new Map(snapshot.map(({ ref, value }) => [ref, value])),
    }
    run = plan
    clearTimeout(settlement)
    clearTimeout(grace)
    outcome = undefined
    if (root) update({
      ...idle, active: true, canTakeOver: true, phase: "working", layer: modal(doc),
      message: state.active && state.phase === "working" ? state.message : "Working…",
      announcement: state.active ? state.announcement : "",
    })
    const stop = bridge.subscribe(highlight)
    let result: RunResult
    try {
      result = await bridge.act(input, { signal: abort.signal })
      if (watched?.changedAt) await beat(Math.max(0, 300 * speed() - (Date.now() - watched.changedAt)), abort.signal)
    } catch (error) {
      result = failure(error instanceof Error ? error.message : "The step failed.")
    } finally {
      stop()
      clearTarget()
      run = undefined
      activeDocuments.delete(doc)
    }
    if (abort.signal.reason === takeoverError) return {
      ...result, ok: false, error: { step: result.error?.step ?? result.steps.length, message: takeoverError },
    }
    if (abort.signal.aborted) return result

    if (result.ok) {
      outcome = { phase: "done", message: "Done." }
    } else if (plan.declined) {
      outcome = { phase: "denied", message: deniedMessage }
    } else {
      const index = result.error?.step ?? -1
      const planned = plan.steps[index]
      const matched = snapshot.find(({ ref }) => ref === planned?.ref)
      const action = plan.gate?.index === index ? plan.gate.action : undefined
      const ref = typeof planned?.step?.ref === "string" ? planned.step.ref.split(">").at(-1)?.trim() : undefined
      const name = action?.label || matched?.label || (ref && !/^c\d+$/.test(ref) ? ref.slice(0, 80) : undefined)
      const [, verb] = stepWords(action?.action ?? planned?.step?.action ?? "", name, action?.component ?? matched?.component, planned?.step?.args?.[0])
      const detail = name ? `Couldn't ${verb} ${stepLabel(name, verb)}.` : "Couldn't complete that step."
      outcome = { phase: "failed", message: `${detail} ${label()} may try another way.` }
    }
    if (root) {
      update({ phase: "working", frame: null, panel: null, layer: modal(doc), preview: "", previewAt: null, request: undefined })
      settle()
    }
    return result
  }

  function takeOver() {
    if (state.held || (!run && !state.canTakeOver)) return
    const layer = modal()
    clearTimeout(settlement)
    clearTimeout(grace)
    outcome = undefined
    run?.abort.abort(takeoverError)
    external?.release()
    clearTarget()
    update({ ...idle, held: true, layer, phase: "taken-over", message: takeoverMessage, announcement: takeoverMessage })
  }

  function resume() {
    if (!state.held) return
    lastStepNotice = -Infinity
    update(idle)
  }

  function reset() {
    if (run || external || state.held) return
    clearTimeout(settlement)
    clearTimeout(grace)
    outcome = undefined
    lastStepNotice = -Infinity
    update(idle)
  }

  return { wrapAllow, run: start, session, takeOver, resume, reset, attach }
}

type PointerApi = { attach: (element: HTMLElement) => () => void; toggleControl: () => void }

type PointerOptions = {
  /** A controller created with createAgentPointer. */
  pointerController: AgentPointerController
  /** The name shown beside the pointer. */
  label?: string
}

function frameStyle({ frame, panel, previewAt }: PointerState) {
  const px = (value: number | undefined) => value === undefined ? "" : `${value}px`
  return {
    "--kf-pointer-x": px(frame?.x), "--kf-pointer-y": px(frame?.y),
    "--kf-pointer-start-x": px(frame?.startX), "--kf-pointer-start-y": px(frame?.startY),
    "--kf-pointer-left": px(frame?.left), "--kf-pointer-top": px(frame?.top),
    "--kf-pointer-width": px(frame?.width), "--kf-pointer-height": px(frame?.height),
    "--kf-pointer-panel-x": px(panel?.x), "--kf-pointer-panel-y": px(panel?.y),
    "--kf-pointer-preview-x": px(previewAt?.x), "--kf-pointer-preview-y": px(previewAt?.y),
    "--kf-pointer-preview-width": px(previewAt?.width),
  }
}

const personUi = { "data-agent-hidden": "", "data-agent-pointer-chrome": "" }

export const agentPointer = definePrimitive({
  name: "agent-pointer",
  options: { pointerController: "value", label: "string" },
  state: (options: PointerOptions) => ({ ...idle, label: options.label ?? "Claude" }),
  sync: (options) => ({ label: options.label ?? "Claude" }),
  api: (context): PointerApi => ({
    attach: (element: HTMLElement): (() => void) =>
      context.options().pointerController.attach(element, (next) => context.store.set(next), () => context.store.get().label),
    toggleControl: (): void => {
      const controller = context.options().pointerController
      if (context.store.get().held) controller.resume()
      else controller.takeOver()
    },
  }),
  slots: (slot) => ({
    root: slot<{}, PointerState>({
      state: (state) => state,
      attrs: (state) => ({ ...personUi, "data-phase": state.phase, "data-held": state.held ? "" : undefined }),
      bind: (el, part) => part.api.attach(el),
    }),
    status: slot<{}, { message: string }>({
      state: ({ message, label }) => ({ message: message || `${label} is ready.` }),
    }),
    announcement: slot({
      attrs: () => ({ ...personUi, role: "status", "aria-live": "polite", "aria-atomic": "true" }),
      bind: (el, part) => {
        let last = ""
        let timer: ReturnType<typeof setTimeout>
        const sync = () => {
          const next = part.store.get().announcement
          if (last === next) return
          last = next
          clearTimeout(timer)
          // Give assistive technology time to register a region newly mounted inside a modal.
          timer = setTimeout(() => { el.textContent = next }, 40)
        }
        sync()
        const stop = part.store.subscribe(sync)
        return () => {
          stop()
          clearTimeout(timer)
        }
      },
    }),
    overlay: slot<{}, PointerState>({
      state: (state) => state,
      attrs: (state) => ({
        ...personUi, popover: "manual", "data-phase": state.phase, "data-anchored": state.frame ? "" : undefined,
        "data-above": state.panel?.above ? "" : undefined,
        "data-flip": state.frame?.flip ? "" : undefined,
      }),
      bind: (el, part) => {
        const position = () => {
          for (const [key, value] of Object.entries(frameStyle(part.store.get()))) el.style.setProperty(key, value)
        }
        position()
        const stop = part.store.subscribe(position)
        el.showPopover?.()
        return () => {
          stop()
          if (el.matches(":popover-open")) el.hidePopover()
        }
      },
    }),
    cursor: slot<{}, { label: string; reduced: boolean }>({
      state: ({ label, reduced }) => ({ label, reduced }),
      attrs: () => ({ "aria-hidden": "true" }),
    }),
    highlight: slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    panel: slot({ attrs: () => personUi }),
    preview: slot<{}, { preview: string }>({
      state: ({ preview }) => ({ preview }),
      attrs: () => ({ "aria-hidden": "true" }),
    }),
    takeOver: slot<{}, { text: string }>({
      role: "button",
      focus: { none: "The native button owns keyboard focus." },
      state: ({ held, label }) => ({ text: held ? `Let ${label} continue` : "Take over" }),
      press: (part) => part.api.toggleControl(),
      attrs: (state) => ({ ...personUi, type: "button", "aria-disabled": state.canTakeOver || state.held ? undefined : "true" }),
    }),
  }),
  // Even while mounted, this is the person's control surface.
  agent: { actions: [], shown: () => false },
})
