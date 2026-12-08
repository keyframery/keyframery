<script module lang="ts">
  import { Tree as SdkTree, treeFromPaths, type TreeMode } from "@ui-sdk/svelte/tree"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type TreeProps<Mode extends TreeMode = "single"> = PartProps<ComponentProps<typeof SdkTree<Mode>>> & SpeedProps
</script>

<script lang="ts" generics='Mode extends TreeMode = "single"'>
  import { setContext } from "svelte"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { classes } from "./classes"
  import { checkableKey } from "./context"
  import TreeItems from "./tree-items.svelte"

  let {
    speed, class: className, style, children: content, items, paths, checkable,
    value = $bindable(), expanded = $bindable(), checked = $bindable(),
    onpointerover, onpointerleave, onfocusin, onfocusout, ...rest
  }: TreeProps<Mode> = $props()
  const data = $derived(items ?? (paths ? treeFromPaths(paths) : undefined))
  setContext(checkableKey, () => checkable)
  useSpeed(() => speed)

  let ready = $state(false)
  let hovering = false
  let glideTimer: ReturnType<typeof setTimeout> | undefined
  $effect(() => {
    const timer = setTimeout(() => { ready = true }, 150)
    return () => {
      clearTimeout(timer)
      clearTimeout(glideTimer)
    }
  })

  const rowSelector = '[data-slot="tree-label"]'
  const markAttribute = "data-kf-tree-hl"

  function mark(root: HTMLElement, row: Element | null) {
    if (!row || row.hasAttribute("data-disabled")) {
      root.setAttribute("data-kf-idle", "")
      return
    }
    for (const old of root.querySelectorAll(`[${markAttribute}]`)) {
      if (old !== row) old.removeAttribute(markAttribute)
    }
    row.setAttribute(markAttribute, "")
    root.removeAttribute("data-kf-idle")
    if (!glideTimer && !root.hasAttribute("data-kf-glide")) {
      glideTimer = setTimeout(() => root.setAttribute("data-kf-glide", ""), 40)
    }
  }

  function rowFrom(root: HTMLElement, target: EventTarget | null) {
    if (!(target instanceof Element)) return null
    const row = target.closest(rowSelector) ?? (target.matches('[data-slot="tree-item"]') ? target.querySelector(`:scope > ${rowSelector}`) : null)
    return row && root.contains(row) ? row : null
  }
</script>

<SdkTree
  data-kf-ready={ready || undefined}
  {...rest}
  {items}
  {paths}
  {checkable}
  bind:value
  bind:expanded
  bind:checked
  class={cn(classes, className)}
  style={withSpeedStyle(style, speedValue(speed))}
  onpointerover={(event) => {
    onpointerover?.(event)
    hovering = true
    const row = rowFrom(event.currentTarget, event.target)
    if (row) mark(event.currentTarget, row)
  }}
  onpointerleave={(event) => {
    onpointerleave?.(event)
    hovering = false
    const root = event.currentTarget
    mark(root, rowFrom(root, root.querySelector(":focus-visible")))
  }}
  onfocusin={(event) => {
    onfocusin?.(event)
    if (!hovering && event.target instanceof Element && event.target.matches(":focus-visible")) {
      mark(event.currentTarget, rowFrom(event.currentTarget, event.target))
    }
  }}
  onfocusout={(event) => {
    onfocusout?.(event)
    if (!hovering && !event.currentTarget.contains(event.relatedTarget as Node | null)) mark(event.currentTarget, null)
  }}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if data}
      <TreeItems items={data} />
    {/if}
  {/snippet}
</SdkTree>
