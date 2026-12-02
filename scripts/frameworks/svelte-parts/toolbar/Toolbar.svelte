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
  class={cn(@@CLASS(Toolbar), className)}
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
