<script module lang="ts">
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import type { KanbanOptions, KanbanState } from "$lib/components/keyframery/core/kanban-core"

  export type KanbanProps = KanbanOptions & Omit<PartProps<SdkPartProps<"section", KanbanState>>, keyof KanbanOptions> & SpeedProps
</script>

<script lang="ts">
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext, untrack } from "svelte"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { cn } from "$lib/utils"
  import KanbanInstructions from "./kanban-instructions.svelte"

  let {
    id: providedId, class: className, style, speed, children, render,
    value = $bindable(), defaultValue, onValueChange,
    selected = $bindable(), defaultSelected, onSelectedChange,
    collapsed = $bindable(), defaultCollapsed, onCollapsedChange,
    label, instructions, disabled, readOnly, allowCardDrag, allowColumnDrag, selectable,
    wipMode, density, windowing, visibleCardIds, saveState, revision, canApply, getId, onBlocked,
    ...rest
  }: KanbanProps = $props()

  useSpeed(() => speed)
  const generatedId = $props.id()

  // Echo initialized bindable values. Undefined options stay uncontrolled in
  // the core so a default value never becomes a second source of truth.
  const changeValue: NonNullable<KanbanOptions["onValueChange"]> = (next, details) => {
    onValueChange?.(next, details)
    if (!details.canceled && value !== undefined) {
      value = next
      syncOptions()
    }
  }
  const changeSelected: NonNullable<KanbanOptions["onSelectedChange"]> = (next, details) => {
    onSelectedChange?.(next, details)
    if (!details.canceled && selected !== undefined) {
      selected = next
      syncOptions()
    }
  }
  const changeCollapsed: NonNullable<KanbanOptions["onCollapsedChange"]> = (next, details) => {
    onCollapsedChange?.(next, details)
    if (!details.canceled && collapsed !== undefined) {
      collapsed = next
      syncOptions()
    }
  }

  function options(): KanbanOptions & { id: string } {
    return {
      id: providedId ?? "ui-sdk-" + generatedId,
      value, defaultValue, onValueChange: changeValue,
      selected, defaultSelected, onSelectedChange: changeSelected,
      collapsed, defaultCollapsed, onCollapsedChange: changeCollapsed,
      label, instructions, disabled, readOnly, allowCardDrag, allowColumnDrag, selectable,
      wipMode, density, windowing, visibleCardIds, saveState, revision, canApply, getId, onBlocked,
    }
  }

  // Give the SDK one stable snapshot per input change. The adapter can then
  // deliver controlled updates to keyed parts without re-entrant option sync.
  let snapshot = $state.raw(untrack(options))
  const handle = usePrimitive(kanban, () => snapshot)
  setContext(kanban, handle)
  const part = usePart(handle, "root")
  function syncOptions() {
    const next = options()
    if (Object.keys(next).some((key) => !Object.is(next[key as keyof typeof next], snapshot[key as keyof typeof next]))) {
      snapshot = next
    }
  }
  $effect.pre(syncOptions)
</script>

{#snippet content(state: KanbanState)}
  <KanbanInstructions />
  {@render children?.(state)}
{/snippet}

{#if part.present}
  <Part tag="section" {part} props={{ ...rest, render, children: content, style: withSpeedStyle(style, speedValue(speed)), class: cn("relative flex w-full min-w-0 flex-col gap-3 text-sm text-foreground", className) }} />
{/if}

<style>
  :global {
    [data-slot=kanban-column] {
      transition: flex-basis calc(240ms * var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-column][data-collapsed] {
      transition-duration: calc(180ms * var(--kf-speed,1));
    }
    [data-slot=kanban-card], [data-slot=kanban-column-count] {
      transition: opacity calc(140ms * var(--kf-speed,1)) var(--ease-house),
        background-color calc(140ms * var(--kf-speed,1)) var(--ease-house),
        color calc(140ms * var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-editor] {
      animation: kf-kanban-editor calc(320ms * var(--kf-speed,1)) var(--ease-house) both;
    }
    @keyframes kf-kanban-editor {
      from { opacity: 0; translate: 0 -4px; }
    }
    [data-drag-preview][data-kanban-preview][data-kanban-settling] {
      translate: var(--kanban-settle-x,0px) var(--kanban-settle-y,0px);
      opacity: 0;
      transition: translate calc((200ms + 60ms * var(--kf-flourish,0)) * var(--kf-speed,1)) var(--kanban-settle-ease,var(--ease-house)),
        opacity calc(200ms * var(--kf-speed,1)) var(--ease-house);
    }
    [data-drag-preview][data-kanban-preview][data-kanban-settling=fade] {
      transition-duration: calc(140ms * var(--kf-speed,1));
    }
    @media (prefers-reduced-motion: reduce) {
      [data-slot^=kanban], [data-drag-preview][data-kanban-preview] {
        transition: none !important;
        animation: none !important;
      }
    }

    [data-slot=kanban] {
      container: kf-kanban / inline-size;
      --kanban-card-radius: calc(var(--kanban-radius,.75rem) * .75);
    }
    .dark [data-slot=kanban], .dark [data-drag-preview][data-kanban-preview] {
      --kanban-card-default: color-mix(in srgb,var(--card) 93%,var(--foreground));
    }
    [data-slot=kanban-card] {
      background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
    }
    [data-slot=kanban-viewport] {
      --kanban-single-column: 0;
      scrollbar-width: thin;
    }
    [data-slot=kanban-column] {
      flex: 0 0 min(var(--kanban-column-width,18rem), 100%);
      order: var(--kanban-column-order,0);
    }
    [data-slot=kanban-column][data-collapsed] { flex-basis: 4rem; }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-header] { flex-direction: column; }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-title] { writing-mode: vertical-rl; }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-actions] { margin: 0; flex-direction: column; }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-count] { max-width: 100%; }
    [data-slot=kanban-column][data-drop-state=blocked] { outline: 1px solid var(--kanban-limit-ink,var(--destructive)); outline-offset: -2px; }
    [data-slot=kanban-column][data-drop-state=valid][data-collapsed] { outline: 2px solid var(--kanban-drop-accent,var(--ring)); outline-offset: -2px; }
    [data-slot=kanban-list][data-windowed] {
      block-size: var(--kanban-list-size);
      display: block;
    }
    [data-slot=kanban-list][data-windowed] > [data-slot=kanban-card] {
      position: absolute;
      inset-inline: 0;
      inset-block-start: var(--kanban-card-offset);
    }
    [data-slot=kanban-card][data-drop-before]::before, [data-slot=kanban-drop-indicator][data-drop-end]::before {
      content: "";
      display: block;
      position: absolute;
      inset-inline: 0;
      inset-block-start: -4px;
      block-size: 2px;
      background: var(--kanban-drop-accent,var(--ring));
      border-radius: 99px;
      pointer-events: none;
    }
    [data-slot=kanban-drop-indicator][data-drop-end]::before { inset: auto .5rem .5rem; }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-list] { gap: .35rem; }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-card] { padding: .45rem .55rem; }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-column] {
      background: color-mix(in srgb, var(--kanban-column-face,var(--muted)) 36%, transparent);
    }
    [data-slot=kanban-card][data-selected] {
      background: color-mix(in srgb,var(--kanban-drop-accent,var(--ring)) 13%,var(--kanban-card-face,var(--kanban-card-default,var(--card))));
      outline: 1px solid color-mix(in srgb,var(--kanban-drop-accent,var(--ring)) 45%,transparent);
    }
    [data-slot=kanban-card][data-dragging] { opacity: .35; }
    [data-drag-preview][data-kanban-preview] {
      overflow: hidden;
      padding: .75rem;
      max-inline-size: min(18rem,calc(100vw - 2rem));
      max-block-size: 5.5rem;
      background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
      color: var(--kanban-card-ink,var(--card-foreground));
      border-radius: calc(var(--kanban-radius,.75rem) * .75);
      box-shadow: 0 0 0 1px rgb(0 0 0 / 12%), 0 14px 30px -10px rgb(0 0 0 / 35%);
      font-size: .875rem;
      font-weight: 550;
    }
    @container kf-kanban (width <= 580px) {
      [data-slot=kanban-viewport] { --kanban-single-column: 1; }
      [data-slot=kanban-column-picker] { display: flex; }
      [data-slot=kanban-column]:not([data-mobile-active]) { display: none; }
      [data-slot=kanban-column][data-mobile-active] { flex-basis: 100%; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-header] { flex-direction: row; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-title] { writing-mode: horizontal-tb; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-actions] { margin-inline-start: auto; flex-direction: row; }
    }
  }
</style>
