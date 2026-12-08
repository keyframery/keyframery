import { elementOf } from "@ui-sdk/svelte/observe"
import { createParts } from "@ui-sdk/svelte/primitive"

import { agentPointer, makeAgentPointer, type AgentPointerOptions } from "$lib/components/keyframery/core/agent-pointer-core"

export function createAgentPointer(options?: AgentPointerOptions) {
  return makeAgentPointer(elementOf, options)
}

export const {
  Root: AgentPointerRoot,
  Status: AgentPointerStatus,
  Announcement: AgentPointerAnnouncement,
  Overlay: AgentPointerOverlay,
  Cursor: AgentPointerCursor,
  Highlight: AgentPointerHighlight,
  Panel: AgentPointerPanel,
  Preview: AgentPointerPreview,
  TakeOver: AgentPointerTakeOver,
} = createParts(agentPointer, {
  root: "div", status: "span", announcement: "span", overlay: "div", cursor: "div",
  highlight: "span", panel: "div", preview: "span", takeOver: "button",
})

export const agentPointerMotion = {
  overlay: "group/pointer pointer-events-none fixed! inset-0! m-0! size-full! max-h-none! max-w-none! overflow-visible! border-0 bg-transparent p-0 text-inherit",
  cursor: "pointer-events-none fixed left-0 top-0 translate-x-(--kf-pointer-x) translate-y-(--kf-pointer-y) transition-[translate] duration-[calc(500ms*var(--kf-speed,1))] ease-house motion-reduce:hidden motion-reduce:transition-none",
  ring: "fixed left-(--kf-pointer-left) top-(--kf-pointer-top) h-(--kf-pointer-height) w-(--kf-pointer-width) opacity-0 group-data-[phase=changed]/pointer:animate-[kf-pointer-change_calc(380ms*var(--kf-speed,1))_var(--ease-house)_both] group-data-[phase=press]/pointer:opacity-100 group-data-[phase=approval]/pointer:opacity-100 motion-reduce:opacity-100 motion-reduce:animate-none",
  ripple: "absolute start-0 top-0 -translate-x-1/2 -translate-y-1/2 opacity-0 group-data-[phase=press]/pointer:animate-[kf-pointer-press_calc(290ms*var(--kf-speed,1))_var(--ease-house)_both] motion-reduce:animate-none",
  preview: "fixed left-(--kf-pointer-preview-x) top-(--kf-pointer-preview-y) inline-flex h-7 max-w-(--kf-pointer-preview-width) items-center overflow-hidden whitespace-nowrap",
  reveal: "block w-max max-w-full truncate animate-[kf-pointer-type_calc(360ms*var(--kf-speed,1))_steps(14,end)_both] motion-reduce:animate-none",
  panel: "pointer-events-none fixed left-(--kf-pointer-panel-x) top-(--kf-pointer-panel-y) w-[min(344px,calc(100vw-24px))] group-data-above/pointer:-translate-y-full",
}
