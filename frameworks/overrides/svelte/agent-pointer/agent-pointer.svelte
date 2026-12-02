<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { AgentPointerController } from "$lib/components/keyframery/core/agent-pointer-core"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type AgentPointerProps = Omit<PartProps<ComponentProps<typeof AgentPointerRoot>>, "children" | "pointerController"> &
    SpeedProps & { controller: AgentPointerController }
</script>

<script lang="ts">
  import { createAttachmentKey, type Attachment } from "svelte/attachments"

  import { Approval } from "$lib/components/keyframery/approval"
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  import {
    AgentPointerRoot, AgentPointerStatus, AgentPointerAnnouncement, AgentPointerOverlay, AgentPointerCursor, AgentPointerHighlight,
    AgentPointerPanel, AgentPointerPreview, AgentPointerTakeOver, agentPointerMotion as motion,
  } from "./parts"

  let { controller, speed, class: className, style, ...rest }: AgentPointerProps = $props()
  const readSpeed = useSpeed(() => speed)
  const rootStyle = $derived(withSpeedStyle(style, readSpeed()))
  const layerStyle = $derived(rootStyle?.match(/(?:^|;)\s*--[^:;]+:[^;]*/g)?.map((declaration) => declaration.replace(/^;/, "").trim()).join(";"))
  const takeOver = "inline-flex h-8 shrink-0 items-center rounded-[9px] border border-border bg-background px-2.5 text-[12px] font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-50"
  const approvalTakeOver = "inline-flex h-8 shrink-0 items-center rounded-md px-2.5 text-[12px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
  const approvalCard = "pointer-events-auto w-full max-w-[344px] [&_[data-slot=approval-title]]:whitespace-normal [&_[data-slot=approval-title]]:[overflow-wrap:anywhere]"
  const statusText = "min-w-0 wrap-anywhere text-[12px] leading-snug text-muted-foreground"
  const modalStatus = "mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-border pt-2"

  const attachment = createAttachmentKey()
  const relocations = new WeakMap<Element, { [key: symbol]: Attachment }>()
  function moveTo(layer: Element | null) {
    if (!layer) return undefined
    const existing = relocations.get(layer)
    if (existing) return existing
    const attach: Attachment = (element) => {
      if (element.parentNode === layer) return
      const marker = element.ownerDocument.createComment("")
      element.before(marker)
      layer.append(element)
      // Moving the overlay dismisses its popover. Restore it inside the modal.
      if (element instanceof HTMLElement && element.getAttribute("popover") === "manual" && !element.matches(":popover-open")) element.showPopover()
      return () => {
        if (marker.isConnected && element.isConnected) marker.replaceWith(element)
        else {
          element.remove()
          marker.remove()
        }
      }
    }
    const props = { [attachment]: attach }
    relocations.set(layer, props)
    return props
  }
</script>

<AgentPointerRoot {...rest} pointerController={controller} style={rootStyle} class={cn("flex min-w-0 items-center gap-2", className)}>
  {#snippet children(state)}
    {#snippet status()}
      <AgentPointerStatus class={statusText}>
        {#snippet children({ message })}{message}{/snippet}
      </AgentPointerStatus>
    {/snippet}
    {#snippet control(classes: string)}
      <AgentPointerTakeOver class={classes}>
        {#snippet children({ text })}{text}{/snippet}
      </AgentPointerTakeOver>
    {/snippet}
    {#snippet approval()}
      {#if state.request}
        {#key state.request.id}
          <Approval request={state.request} autoFocus="deny" class={approvalCard}>
            {#snippet leadingAction()}
              {#if state.canTakeOver}{@render control(approvalTakeOver)}{/if}
            {/snippet}
          </Approval>
        {/key}
      {/if}
    {/snippet}
    <div class={cn("flex min-w-0 flex-col gap-2", state.layer && "invisible")}>
      <div class="flex min-w-0 items-center gap-2">
        {@render status()}
        {#if !state.layer && !state.request && (state.canTakeOver || state.held)}
          {@render control(takeOver)}
        {/if}
      </div>
      {#if state.request && !state.panel && !state.layer}
        <AgentPointerPanel>{@render approval()}</AgentPointerPanel>
      {/if}
    </div>
    {#key state.layer}
      <AgentPointerAnnouncement class="sr-only" {...moveTo(state.layer)} />
      {#if state.layer}
        {#if state.request && !state.panel}
          <AgentPointerPanel class="mt-3" style={layerStyle} {...moveTo(state.layer)}>
            {@render approval()}
          </AgentPointerPanel>
        {:else if !state.request && (state.canTakeOver || state.held)}
          <AgentPointerPanel class={modalStatus} style={layerStyle} {...moveTo(state.layer)}>
            {@render status()}
            {@render control(takeOver)}
          </AgentPointerPanel>
        {/if}
      {/if}
      {#if state.active && state.frame}
        <AgentPointerOverlay class={motion.overlay} style={layerStyle} {...moveTo(state.layer)}>
          <AgentPointerHighlight class={cn(motion.ring, "rounded-[9px] outline-solid outline-[length:var(--agent-pointer-ring,2px)] outline-[color:var(--agent-pointer-accent,var(--primary))]")} />
          <AgentPointerCursor class={motion.cursor}>
            {#snippet children({ label })}
              <span class={cn(motion.ripple, "size-8 rounded-full border-2 border-[color:var(--agent-pointer-accent,var(--primary))]")}></span>
              <svg viewBox="0 0 24 24" class="block size-[var(--agent-pointer-size,25px)] overflow-visible drop-shadow-sm" fill="var(--agent-pointer-accent,var(--primary))" stroke="var(--background)" stroke-width="1.35" focusable="false">
                <path d="M3 2.5 20 10l-7.6 2.2-3.8 7.3L3 2.5Z" stroke-linejoin="round" />
              </svg>
              <span class="absolute start-5 top-[15px] max-w-[min(12rem,50vw)] truncate rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-accent,var(--primary))] px-2 py-1 text-[length:var(--agent-pointer-font,12px)] leading-none font-semibold text-[color:var(--agent-pointer-ink,var(--primary-foreground))] shadow-sm group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{label}</span>
            {/snippet}
          </AgentPointerCursor>
          {#if state.preview && state.previewAt}
            <AgentPointerPreview class={cn(motion.preview, "rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-preview,var(--popover))] px-2 py-1 text-[12px] text-[color:var(--agent-pointer-preview-ink,var(--popover-foreground))] shadow-md ring-1 ring-border")}>
              {#snippet children({ preview })}<span class={motion.reveal}>{preview}</span>{/snippet}
            </AgentPointerPreview>
          {/if}
          {#if state.request && state.panel}
            <AgentPointerPanel class={motion.panel}>{@render approval()}</AgentPointerPanel>
          {/if}
        </AgentPointerOverlay>
      {/if}
    {/key}
  {/snippet}
</AgentPointerRoot>

<style>
  :global {
    @starting-style{[data-slot=agent-pointer-cursor]{translate:var(--kf-pointer-start-x) var(--kf-pointer-start-y)}}
    @keyframes kf-pointer-press{0%{scale:0.55;opacity:0.88}100%{scale:calc(1.3 + 0.75*var(--kf-flourish,1));opacity:0}}
    @keyframes kf-pointer-change{0%{opacity:0.45}30%{opacity:1}100%{opacity:0.65}}
    @keyframes kf-pointer-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
  }
</style>
