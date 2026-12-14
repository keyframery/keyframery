import { type ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
/* --agent-pointer-accent: Cursor, target and ripple.
   --agent-pointer-ink: Cursor label text.
   --agent-pointer-preview: Value preview surface.
   --agent-pointer-preview-ink: Value preview text.
   --agent-pointer-size: Cursor size.
   --agent-pointer-radius: Label and preview corners.
   --agent-pointer-font: Label text size.
   --agent-pointer-ring: Target outline thickness. */

import { Portal } from "@solidjs/web"

import {
  AgentPointerRoot, AgentPointerStatus, AgentPointerAnnouncement, AgentPointerOverlay, AgentPointerCursor, AgentPointerHighlight,
  AgentPointerPanel, AgentPointerPreview, AgentPointerTakeOver, agentPointerMotion as motion, agentPointerKeyframes,
} from "./lib/agent-pointer-parts"
import type { AgentPointerController } from "./lib/agent-pointer-parts"
import { Approval } from "./approval"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

export { createAgentPointer, type AgentPointerController, type AgentPointerOptions } from "./lib/agent-pointer-parts"

const takeOver = "inline-flex h-8 shrink-0 items-center rounded-[9px] border border-border bg-background px-2.5 text-[12px] font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-50"
const approvalTakeOver = "inline-flex h-8 shrink-0 items-center rounded-md px-2.5 text-[12px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
const approvalCard = "pointer-events-auto w-full max-w-[344px] [&_[data-slot=approval-title]]:whitespace-normal [&_[data-slot=approval-title]]:[overflow-wrap:anywhere]"
const statusText = "min-w-0 wrap-anywhere text-[12px] leading-snug text-muted-foreground"
const modalStatus = "mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-border pt-2"

export type AgentPointerProps = Omit<ComponentProps<typeof AgentPointerRoot>, "children" | "pointerController"> & SpeedProps & {
  /** A controller created with createAgentPointer. */
  controller: AgentPointerController
}

/** Agent status, decorative pointer, and the person's controls. */
export function AgentPointer(inputProps: AgentPointerProps) {
  const props = omit(inputProps, "controller", "speed", "class", "style")
  const rootStyle = inputProps.style
  return (
    <Speed speed={inputProps.speed}><AgentPointerRoot
      {...props}
      pointerController={inputProps.controller}
      style={rootStyle}
      class={withClass("flex min-w-0 items-center gap-2", inputProps.class)}
    >
      {(state) => {
        // The layer can move into a native modal. Carry the local CSS variables along with it.
        const styled = typeof rootStyle === "function" ? rootStyle(state) : rootStyle
        const layerStyle = styled && Object.fromEntries(Object.entries(styled).filter(([key]) => key.startsWith("--")))
        const control = (buttonClass: string) => (
          <AgentPointerTakeOver class={buttonClass}>{({ text }) => text}</AgentPointerTakeOver>
        )
        const approval = state.request && (
          <Approval request={state.request} autoFocus="deny" class={approvalCard}
            leadingAction={state.canTakeOver && control(approvalTakeOver)} />
        )
        const overlay = state.active && state.frame && (
          <AgentPointerOverlay class={motion.overlay} style={layerStyle}>
            {state.frame && (
              <>
                <AgentPointerHighlight class={cn(motion.ring, "rounded-[9px] outline-solid outline-[length:var(--agent-pointer-ring,2px)] outline-[color:var(--agent-pointer-accent,var(--primary))]")} />
                <AgentPointerCursor class={motion.cursor}>
                  {({ label }) => (
                    <>
                      <span class={cn(motion.ripple, "size-8 rounded-full border-2 border-[color:var(--agent-pointer-accent,var(--primary))]")} />
                      <svg viewBox="0 0 24 24" class="block size-[var(--agent-pointer-size,25px)] overflow-visible drop-shadow-sm" fill="var(--agent-pointer-accent,var(--primary))" stroke="var(--background)" stroke-width="1.35">
                        <path d="M3 2.5 20 10l-7.6 2.2-3.8 7.3L3 2.5Z" stroke-linejoin="round" />
                      </svg>
                      <span class="absolute start-5 top-[15px] max-w-[min(12rem,50vw)] truncate rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-accent,var(--primary))] px-2 py-1 text-[length:var(--agent-pointer-font,12px)] leading-none font-semibold text-[color:var(--agent-pointer-ink,var(--primary-foreground))] shadow-sm group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{label}</span>
                    </>
                  )}
                </AgentPointerCursor>
                {state.preview && state.previewAt && (
                  <AgentPointerPreview class={cn(motion.preview, "rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-preview,var(--popover))] px-2 py-1 text-[12px] text-[color:var(--agent-pointer-preview-ink,var(--popover-foreground))] shadow-md ring-1 ring-border")}>
                    {({ preview }) => <span class={motion.reveal}>{preview}</span>}
                  </AgentPointerPreview>
                )}
              </>
            )}
            {approval && state.panel && (
              <AgentPointerPanel class={motion.panel}>{approval}</AgentPointerPanel>
            )}
          </AgentPointerOverlay>
        )
        return (
          <>
            <style>{agentPointerKeyframes}</style>
            <div class={cn("flex min-w-0 flex-col gap-2", state.layer && "invisible")}>
              <div class="flex min-w-0 items-center gap-2">
                <AgentPointerStatus class={statusText}>{({ message }) => message}</AgentPointerStatus>
                {!state.layer && !state.request && (state.canTakeOver || state.held) && control(takeOver)}
              </div>
              {approval && !state.panel && !state.layer && <AgentPointerPanel>{approval}</AgentPointerPanel>}
            </div>
            {state.layer ? <Portal mount={state.layer}>
              <>
                <AgentPointerAnnouncement class="sr-only" />
                {approval
                  ? !state.panel && <AgentPointerPanel class="mt-3" style={layerStyle}>{approval}</AgentPointerPanel>
                  : (state.canTakeOver || state.held) && (
                    <AgentPointerPanel class={modalStatus} style={layerStyle}>
                      <AgentPointerStatus class={statusText}>{({ message }) => message}</AgentPointerStatus>
                      {control(takeOver)}
                    </AgentPointerPanel>
                  )}
              </>
            </Portal> : <AgentPointerAnnouncement class="sr-only" />}
            {state.layer && overlay ? <Portal mount={state.layer}>{overlay}</Portal> : overlay}
          </>
        )
      }}
    </AgentPointerRoot></Speed>
  )
}
