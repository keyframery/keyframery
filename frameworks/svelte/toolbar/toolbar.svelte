<script module lang="ts">
  import { Toolbar as SdkToolbar } from "@ui-sdk/svelte/toolbar"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type ToolbarProps = PartProps<ComponentProps<typeof SdkToolbar>> & SpeedProps
</script>

<script lang="ts">
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  let { speed, class: className, style, onpointerover, onpointerleave, onfocusin, onfocusout, onclick, ...rest }: ToolbarProps = $props()
  useSpeed(() => speed)

  const itemSelector = '[data-slot="toolbar-button"],[data-slot="toolbar-link"],[data-slot="toggle"]'
  const markAttribute = "data-kf-toolbar-hl"
  let hovering = false
  let glideTimer: ReturnType<typeof setTimeout> | undefined
  $effect(() => () => clearTimeout(glideTimer))

  function mark(root: HTMLElement, item: Element | null) {
    if (!item || item.hasAttribute("data-disabled")) {
      root.setAttribute("data-kf-idle", "")
      return
    }
    for (const old of root.querySelectorAll(`[${markAttribute}]`)) {
      if (old !== item) old.removeAttribute(markAttribute)
    }
    item.setAttribute(markAttribute, "")
    root.removeAttribute("data-kf-idle")
    if (!glideTimer && !root.hasAttribute("data-kf-glide")) {
      glideTimer = setTimeout(() => root.setAttribute("data-kf-glide", ""), 40)
    }
  }

  function itemFrom(root: HTMLElement, target: EventTarget | null) {
    const item = target instanceof Element ? target.closest(itemSelector) : null
    return item && root.contains(item) ? item : null
  }
</script>

<SdkToolbar
  {...rest}
  class={cn("relative isolate [anchor-scope:--kf-toolbar-hl] [&_[data-kf-toolbar-hl]]:[anchor-name:--kf-toolbar-hl] before:pointer-events-none before:absolute before:-z-10 before:[position-anchor:--kf-toolbar-hl] before:top-[anchor(top)] before:right-[anchor(right)] before:bottom-[anchor(bottom)] before:left-[anchor(left)] before:scale-100 before:opacity-100 before:transition-[opacity,scale] before:duration-[calc(200ms*var(--kf-speed,1))] before:ease-house data-kf-glide:before:[transition:top_calc(360ms*var(--kf-speed,1))_var(--ease-spring),right_calc(360ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(360ms*var(--kf-speed,1))_var(--ease-spring),left_calc(360ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(200ms*var(--kf-speed,1))_var(--ease-house),scale_calc(200ms*var(--kf-speed,1))_var(--ease-house)] data-kf-idle:before:scale-[calc(1-0.08*var(--kf-flourish,1))] data-kf-idle:before:opacity-0 not-has-[[data-kf-toolbar-hl]]:before:opacity-0 motion-reduce:before:[transition:none]! flex items-center gap-[var(--toolbar-gap,0.125rem)] data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch w-fit rounded-[var(--toolbar-radius,12px)] bg-[var(--toolbar-face,var(--popover))] p-1 text-[color:var(--toolbar-ink,var(--popover-foreground))] before:rounded-[var(--toolbar-item-radius,8px)] before:bg-[var(--toolbar-accent,var(--accent))] dark:before:bg-[color-mix(in_oklab,var(--toolbar-accent,var(--accent))_70%,transparent)] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-8px_rgb(0_0_0/0.7)]", className)}
  style={withSpeedStyle(style, speedValue(speed))}
  onpointerover={(event) => {
    onpointerover?.(event)
    hovering = true
    const item = itemFrom(event.currentTarget, event.target)
    if (item) mark(event.currentTarget, item)
  }}
  onpointerleave={(event) => {
    onpointerleave?.(event)
    hovering = false
    const root = event.currentTarget
    mark(root, itemFrom(root, root.querySelector(":focus-visible")))
  }}
  onfocusin={(event) => {
    onfocusin?.(event)
    if (event.target instanceof Element && event.target.matches(":focus-visible")) {
      mark(event.currentTarget, itemFrom(event.currentTarget, event.target))
    }
  }}
  onfocusout={(event) => {
    onfocusout?.(event)
    if (!hovering && !event.currentTarget.contains(event.relatedTarget as Node | null)) mark(event.currentTarget, null)
  }}
  onclick={(event) => {
    onclick?.(event)
    const item = itemFrom(event.currentTarget, event.target)
    if (item) mark(event.currentTarget, item)
  }}
/>
