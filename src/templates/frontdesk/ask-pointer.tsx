"use client"

import { MousePointer2 } from "lucide-react"
import * as React from "react"
import { createPortal } from "react-dom"

import {
  AgentPointerAnnouncement, AgentPointerCursor, AgentPointerHighlight, AgentPointerOverlay, AgentPointerPanel,
  AgentPointerRoot, agentPointerKeyframes, agentPointerMotion, type AgentPointerController,
} from "@/components/primitives/agent-pointer"
import { Approval, ApprovalActions, useApproval, type ApprovalRequest } from "@/components/primitives/approval"
import { ApprovalDescription, ApprovalTitle } from "@/components/ui/approval"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { approveAskTask, isRiskyChange, pointer, taskCanApproveAll } from "./agent"
import { useAsk } from "./ask"
import { placeAsk } from "./ask-placement"
import { translate, useLanguage, useT } from "./i18n"
import { useStore } from "./store"

type PointerState = Parameters<Parameters<AgentPointerController["attach"]>[1]>[0]
type PointerView = Pick<PointerState, "request" | "message" | "frame"> & { scope: HTMLElement | null }
const idle: PointerView = { request: undefined, message: "", frame: null, scope: null }
let view = idle
const listeners = new Set<() => void>()
const subscribe = (listen: () => void) => {
  listeners.add(listen)
  return () => { listeners.delete(listen) }
}

export function useAskPointer() {
  return React.useSyncExternalStore(subscribe, () => view, () => idle)
}

function approvalVerb(request: ApprovalRequest) {
  const verbs: Record<string, string> = {
    Adds: "Add", Archives: "Archive", Cancels: "Cancel",
    Changes: "Apply change", Clears: "Clear", Connects: "Connect", Completes: "Complete task", Creates: "Create", Deletes: "Delete",
    Disconnects: "Disconnect", Enables: "Enable", Hides: "Hide",
    Imports: "Import", Invites: "Send invite", Makes: "Apply setting", Marks: "Mark", Matches: "Use system theme",
    Opens: "Open and mark read", Pauses: "Pause", Posts: "Post reply", Publishes: "Publish",
    Refunds: "Issue refund", Removes: "Remove", Reopens: "Reopen", Replaces: "Replace", Revokes: "Revoke", Requests: "Send request",
    Resets: "Reset", Restores: "Restore", Saves: "Save", Sends: "Send", Sets: "Apply setting",
    Signs: request.title.startsWith("Signs in") ? "Sign in" : "Sign out",
    Subscribes: "Subscribe", Switches: "Switch", Turns: "Apply setting", Unsubscribes: "Unsubscribe",
    Updates: "Update", Verifies: "Verify",
  }
  return verbs[request.title.split(" ")[0]] ?? "Confirm change"
}

export function AskDecision({ request, closeOnEscape = true }: { request: ApprovalRequest; closeOnEscape?: boolean }) {
  const t = useT()
  const language = useLanguage()
  const destructive = isRiskyChange(request.step) || /^Archives\b/.test(request.title)
  return (
    <Approval
      data-agent-hidden=""
      data-ask-decision=""
      status={request.status}
      onApprove={() => request.approve()}
      onDeny={(reason) => request.deny(reason)}
      risk={destructive ? "high" : "medium"}
      className="pointer-events-auto w-full min-w-0 overflow-hidden rounded-[10px] border border-border bg-popover text-start text-popover-foreground shadow-sm"
    >
      <div className="space-y-1 px-3 py-2.5">
        <ApprovalTitle className="whitespace-normal">{t("Needs your OK")}</ApprovalTitle>
        <ApprovalDescription className="max-h-[25dvh] overflow-y-auto whitespace-pre-wrap wrap-anywhere leading-5">
          {request.title}
        </ApprovalDescription>
      </div>
      <DecisionActions
        label={translate(language, approvalVerb(request))} destructive={destructive} onEscape={closeOnEscape ? request.deny : undefined}
        approveAll={taskCanApproveAll(request) ? () => approveAskTask(request) : undefined}
      />
    </Approval>
  )
}

function DecisionActions({ label, destructive, onEscape, approveAll }: {
  label: string; destructive: boolean; onEscape?: () => void; approveAll?: () => void
}) {
  const { api } = useApproval()
  const t = useT()
  const decline = React.useRef<HTMLButtonElement>(null)
  const [actions, setActions] = React.useState<HTMLDivElement | null>(null)
  React.useLayoutEffect(() => {
    const button = decline.current
    if (!button || !actions) return
    const doc = button.ownerDocument
    const previous = doc.activeElement
    const focus = () => button.focus({ preventScroll: !button.closest('[aria-modal="true"],[data-ask-compact]') })
    focus()
    const frame = doc.defaultView?.requestAnimationFrame(() => {
      if (!actions.contains(doc.activeElement)) focus()
    })
    // The approval may be inside a menu. Leave the key on its button, not the menu's roving focus.
    const ownKeys = (event: KeyboardEvent) => { if (event.key !== "Escape") event.stopPropagation() }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !onEscape) return
      event.preventDefault()
      event.stopImmediatePropagation()
      onEscape()
    }
    actions.addEventListener("keydown", ownKeys)
    doc.defaultView?.addEventListener("keydown", escape, true)
    return () => {
      if (frame !== undefined) doc.defaultView?.cancelAnimationFrame(frame)
      actions.removeEventListener("keydown", ownKeys)
      doc.defaultView?.removeEventListener("keydown", escape, true)
      if ((actions.contains(doc.activeElement) || doc.activeElement === doc.body) && previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [actions, onEscape])

  return (
    <ApprovalActions ref={setActions} className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-border bg-muted/35 px-2.5 py-2">
      <AskRunControls />
      <div className="ms-auto flex items-center gap-1.5">
        <Button ref={decline} type="button" size="sm" data-action="deny" onClick={(event) => api.pressDeny(event.nativeEvent)}>{t("Decline")}</Button>
        <Button type="button" size="sm" variant={destructive ? "destructive" : "primary"} data-action="approve" onClick={(event) => api.approve(event.nativeEvent)}>
          {label}
        </Button>
      </div>
      {approveAll && (
        <div className="flex basis-full justify-end">
          <Button type="button" size="sm" variant="ghost" onClick={approveAll} className="text-muted-foreground hover:text-foreground">
            {t("Approve all for this task")}
          </Button>
        </div>
      )}
    </ApprovalActions>
  )
}

/** The same controls work in the widget, in a modal scope, or for an external WebMCP call. */
export function AskRunControls({ includeStop = false, held = false }: { includeStop?: boolean; held?: boolean }) {
  const ask = useAsk()
  const t = useT()
  return (
    <div className="flex shrink-0 items-center gap-1">
      {includeStop && ask.working && <Button type="button" size="sm" variant="ghost" onClick={() => ask.stop()}>{t("Stop")}</Button>}
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => held ? pointer.resume() : ask.working ? ask.takeOver() : pointer.takeOver()}
        className="text-muted-foreground hover:text-foreground"
      >
        {held ? t("Let Ask Larkspur continue") : t("Take over")}
      </Button>
    </div>
  )
}

function visible(element: HTMLElement) {
  return !!element.getClientRects().length && !element.closest('[hidden],[inert],[aria-hidden="true"]')
}

/** beta.24 also renders aria-modal divs and pointer-modal menus, outside the native modal lookup. */
function usePopupScope(active: boolean, request: ApprovalRequest | undefined, nativeLayer: Element | null) {
  const [scope, setScope] = React.useState<HTMLElement | null>(null)
  React.useLayoutEffect(() => {
    if (!active) { setScope(null); return }
    const refresh = () => {
      const menu = request?.step.confirm === undefined ? undefined : [...document.querySelectorAll<HTMLElement>("[data-agent-confirm]")].find(
        (element) => element.getAttribute("data-agent-confirm") === request.step.confirm &&
          element.closest('[role="menu"]') && visible(element),
      )?.closest<HTMLElement>('[role="menu"]')
      const modal = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]')]
        .filter((element) => !element.hasAttribute("data-ask-panel") && visible(element)).at(-1)
      setScope(menu ?? (nativeLayer instanceof HTMLElement ? nativeLayer : null) ?? modal ?? null)
    }
    refresh()
    const observer = new MutationObserver((records) => {
      if (records.some(({ target }) => target instanceof Element && !target.closest("[data-agent-pointer-chrome]"))) refresh()
    })
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-open", "aria-modal", "aria-hidden", "hidden", "inert"] })
    return () => observer.disconnect()
  }, [active, nativeLayer, request])
  return scope
}

function ScopedMenuApproval({ scope, request, frame, rtl }: {
  scope: HTMLElement; request: ApprovalRequest; frame: PointerState["frame"]; rtl: boolean
}) {
  const panel = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const sheet = panel.current
    if (!sheet) return
    const viewport = window.visualViewport
    const place = () => {
      const marked = [...scope.querySelectorAll("[data-agent-confirm]")].find(
        (element) => element.getAttribute("data-agent-confirm") === request.step.confirm,
      )
      const fit = placeAsk({
        left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0,
        width: viewport?.width ?? window.innerWidth, height: viewport?.height ?? window.innerHeight,
      }, marked?.getBoundingClientRect() ?? frame, rtl, {
        width: 344, height: sheet.scrollHeight, minWidth: 260, minHeight: 94,
      })
      sheet.style.visibility = fit ? "visible" : "hidden"
      if (!fit) return
      sheet.style.left = `${fit.left}px`
      sheet.style.top = `${fit.top}px`
      sheet.style.width = `${fit.width}px`
      sheet.style.maxHeight = `${fit.height}px`
    }
    place()
    const sizes = new ResizeObserver(place)
    sizes.observe(sheet)
    viewport?.addEventListener("resize", place)
    window.addEventListener("resize", place)
    return () => {
      sizes.disconnect()
      viewport?.removeEventListener("resize", place)
      window.removeEventListener("resize", place)
    }
  }, [scope, request, frame, rtl])

  return (
    <AgentPointerPanel
      ref={panel}
      data-ask-compact=""
      className="pointer-events-auto fixed w-[min(344px,calc(100vw-24px))] overflow-y-auto rounded-[10px]"
    >
      <AskDecision key={request.id} request={request} />
    </AgentPointerPanel>
  )
}

function PointerPresentation({ state }: { state: PointerState }) {
  const t = useT()
  const ask = useAsk()
  const rtl = useStore().state.appearance.dir === "rtl"
  const { request, message, frame } = state
  const controls = !!request || ask.working || (state.active && state.phase !== "done") || state.held
  const scope = usePopupScope(controls, request, state.layer)
  const menu = scope?.getAttribute("role") === "menu"
  React.useLayoutEffect(() => {
    if (view.request === request && view.message === message && view.frame === frame && view.scope === scope) return
    view = { request, message, frame, scope }
    listeners.forEach((listen) => listen())
  }, [request, message, frame, scope])

  const decision = request && <AskDecision key={request.id} request={request} />
  const overlay = (state.active && state.frame || menu && request) && (
    <AgentPointerOverlay className={agentPointerMotion.overlay}>
      {state.frame && (
        <>
          <AgentPointerHighlight className={cn(agentPointerMotion.ring, "rounded-lg outline-2 outline-primary")} />
          <AgentPointerCursor className={agentPointerMotion.cursor}>
            <MousePointer2 size={23} fill="var(--primary)" stroke="var(--background)" strokeWidth={1.4} className="drop-shadow-sm" />
            <span className="absolute start-5 top-[15px] whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[11px] leading-none font-semibold text-primary-foreground group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{t("Ask")}</span>
          </AgentPointerCursor>
        </>
      )}
      {menu && scope && request && <ScopedMenuApproval scope={scope} request={request} frame={frame} rtl={rtl} />}
    </AgentPointerOverlay>
  )
  const status = (
    <div className="pointer-events-auto flex min-w-0 items-center justify-between gap-2 text-[12px] text-muted-foreground">
      <p className="min-w-0 wrap-anywhere">{message || t("Working…")}</p>
      <AskRunControls includeStop held={state.held} />
    </div>
  )
  const scoped = (
    <>
      <AgentPointerAnnouncement className="sr-only" />
      {controls && !menu && (
        <AgentPointerPanel className="mt-3" data-ask-working="">
          {decision ?? status}
        </AgentPointerPanel>
      )}
      {overlay}
    </>
  )

  return (
    <>
      {scope ? createPortal(scoped, scope) : (
        <>
          <AgentPointerAnnouncement className="sr-only" />
          {overlay}
          {!ask.open && !ask.working && !!request && (
            <AgentPointerPanel className="pointer-events-auto fixed end-3 bottom-3 z-[71] w-[min(344px,calc(100vw-24px))] rounded-[10px] border border-border bg-popover shadow-sm">
              {decision ?? <div className="px-3 py-2">{status}</div>}
            </AgentPointerPanel>
          )}
        </>
      )}
    </>
  )
}

/** One mounted pointer follows Frontdesk across shell and bare routes. */
export function AskPointer() {
  const t = useT()
  return (
    <AgentPointerRoot dir={useStore().state.appearance.dir} pointerController={pointer} label={t("Ask Larkspur")} className="pointer-events-none fixed end-3 bottom-3 z-[71]">
      {(state) => (
        <>
          <style href="kf-agent-pointer" precedence="default">{agentPointerKeyframes}</style>
          <PointerPresentation state={state} />
        </>
      )}
    </AgentPointerRoot>
  )
}
