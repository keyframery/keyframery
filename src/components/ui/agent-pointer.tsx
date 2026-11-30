"use client"

/* --agent-pointer-accent: Cursor, target and ripple.
   --agent-pointer-ink: Cursor label text.
   --agent-pointer-preview: Value preview surface.
   --agent-pointer-preview-ink: Value preview text.
   --agent-pointer-size: Cursor size.
   --agent-pointer-radius: Label and preview corners.
   --agent-pointer-font: Label text size.
   --agent-pointer-ring: Target outline thickness. */

import * as React from "react"
import { createPortal } from "react-dom"

import {
  AgentPointerRoot, AgentPointerStatus, AgentPointerAnnouncement, AgentPointerOverlay, AgentPointerCursor, AgentPointerHighlight,
  AgentPointerPanel, AgentPointerPreview, AgentPointerTakeOver, agentPointerMotion as motion, agentPointerKeyframes,
} from "@/components/primitives/agent-pointer"
import type { AgentPointerController } from "@/components/primitives/agent-pointer"
import { Approval } from "@/components/ui/approval"
import { useSpeedStyle, withSpeed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

export { createAgentPointer, type AgentPointerController, type AgentPointerOptions } from "@/components/primitives/agent-pointer"

const takeOver = "inline-flex h-8 shrink-0 items-center rounded-[9px] border border-border bg-background px-2.5 text-[12px] font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-50"
const approvalTakeOver = "inline-flex h-8 shrink-0 items-center rounded-md px-2.5 text-[12px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
const approvalCard = "pointer-events-auto w-full max-w-[344px] [&_[data-slot=approval-title]]:whitespace-normal [&_[data-slot=approval-title]]:[overflow-wrap:anywhere]"
const statusText = "min-w-0 wrap-anywhere text-[12px] leading-snug text-muted-foreground"
const modalStatus = "mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-border pt-2"

export type AgentPointerProps = Omit<React.ComponentProps<typeof AgentPointerRoot>, "children" | "pointerController"> & SpeedProps & {
  /** A controller created with createAgentPointer. */
  controller: AgentPointerController
}

/** Agent status, decorative pointer, and the person's controls. */
export function AgentPointer({ controller, speed, className, style, ...props }: AgentPointerProps) {
  const rootStyle = useSpeedStyle(withSpeed(style, speed))
  return (
    <AgentPointerRoot
      {...props}
      pointerController={controller}
      style={rootStyle}
      className={typeof className === "function" ? (state) => cn("flex min-w-0 items-center gap-2", className(state)) : cn("flex min-w-0 items-center gap-2", className)}
    >
      {(state) => {
        // The layer can move into a native modal. Carry the local CSS variables along with it.
        const styled = typeof rootStyle === "function" ? rootStyle(state) : rootStyle
        const layerStyle = styled && Object.fromEntries(Object.entries(styled).filter(([key]) => key.startsWith("--")))
        const control = (className: string) => (
          <AgentPointerTakeOver className={className}>{({ text }) => text}</AgentPointerTakeOver>
        )
        const approval = state.request && (
          <Approval key={state.request.id} request={state.request} autoFocus="deny" className={approvalCard}
            leadingAction={state.canTakeOver && control(approvalTakeOver)} />
        )
        const overlay = state.active && state.frame && (
          <AgentPointerOverlay className={motion.overlay} style={layerStyle}>
            {state.frame && (
              <>
                <AgentPointerHighlight className={cn(motion.ring, "rounded-[9px] outline-solid outline-[length:var(--agent-pointer-ring,2px)] outline-[color:var(--agent-pointer-accent,var(--primary))]")} />
                <AgentPointerCursor className={motion.cursor}>
                  {({ label }) => (
                    <>
                      <span className={cn(motion.ripple, "size-8 rounded-full border-2 border-[color:var(--agent-pointer-accent,var(--primary))]")} />
                      <svg viewBox="0 0 24 24" className="block size-[var(--agent-pointer-size,25px)] overflow-visible drop-shadow-sm" fill="var(--agent-pointer-accent,var(--primary))" stroke="var(--background)" strokeWidth="1.35" focusable="false">
                        <path d="M3 2.5 20 10l-7.6 2.2-3.8 7.3L3 2.5Z" strokeLinejoin="round" />
                      </svg>
                      <span className="absolute start-5 top-[15px] max-w-[min(12rem,50vw)] truncate rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-accent,var(--primary))] px-2 py-1 text-[length:var(--agent-pointer-font,12px)] leading-none font-semibold text-[color:var(--agent-pointer-ink,var(--primary-foreground))] shadow-sm group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{label}</span>
                    </>
                  )}
                </AgentPointerCursor>
                {state.preview && state.previewAt && (
                  <AgentPointerPreview className={cn(motion.preview, "rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-preview,var(--popover))] px-2 py-1 text-[12px] text-[color:var(--agent-pointer-preview-ink,var(--popover-foreground))] shadow-md ring-1 ring-border")}>
                    {({ preview }) => <span className={motion.reveal}>{preview}</span>}
                  </AgentPointerPreview>
                )}
              </>
            )}
            {approval && state.panel && (
              <AgentPointerPanel className={motion.panel}>{approval}</AgentPointerPanel>
            )}
          </AgentPointerOverlay>
        )
        return (
          <>
            <style href="kf-agent-pointer" precedence="default">{agentPointerKeyframes}</style>
            <div className={cn("flex min-w-0 flex-col gap-2", state.layer && "invisible")}>
              <div className="flex min-w-0 items-center gap-2">
                <AgentPointerStatus className={statusText}>{({ message }) => message}</AgentPointerStatus>
                {!state.layer && !state.request && (state.canTakeOver || state.held) && control(takeOver)}
              </div>
              {approval && !state.panel && !state.layer && <AgentPointerPanel>{approval}</AgentPointerPanel>}
            </div>
            {state.layer ? createPortal(
              <>
                <AgentPointerAnnouncement className="sr-only" />
                {approval
                  ? !state.panel && <AgentPointerPanel className="mt-3" style={layerStyle}>{approval}</AgentPointerPanel>
                  : (state.canTakeOver || state.held) && (
                    <AgentPointerPanel className={modalStatus} style={layerStyle}>
                      <AgentPointerStatus className={statusText}>{({ message }) => message}</AgentPointerStatus>
                      {control(takeOver)}
                    </AgentPointerPanel>
                  )}
              </>,
              state.layer,
            ) : <AgentPointerAnnouncement className="sr-only" />}
            {state.layer && overlay ? createPortal(overlay, state.layer) : overlay}
          </>
        )
      }}
    </AgentPointerRoot>
  )
}
