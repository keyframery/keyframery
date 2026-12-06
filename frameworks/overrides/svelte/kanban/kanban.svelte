<script module lang="ts">
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import type { KanbanOptions, KanbanState } from "$lib/components/keyframery/core/kanban-core"

  export type KanbanProps = KanbanOptions & Omit<PartProps<SdkPartProps<"section", KanbanState>>, keyof KanbanOptions> & SpeedProps
</script>

<script lang="ts">
/* Theming variables:
   --kanban-column-face (a quiet mix of --muted), --kanban-card-face (--card),
   --kanban-card-ink (--card-foreground), --kanban-drop-accent (--ring), --kanban-limit-ink (--destructive),
   --kanban-count-ink (--muted-foreground), --kanban-placeholder (4% of --kanban-drop-accent),
   --kanban-source-face (the drop slot's face), --kanban-reason-size (0.78125rem),
   --kanban-success (oklch(.62 .16 150)), --kanban-card-shadow (theme-dependent), --kanban-payments-ink (--chart-1 hue),
   --kanban-delivery-ink (--chart-2 hue), --kanban-receipts-ink (--chart-3 hue shifted), --kanban-taxes-ink (--chart-4 hue),
   --kanban-cart-ink (--chart-5 hue shifted), --kanban-column-width (18rem), --kanban-gap (0.75rem), --kanban-radius (0.875rem),
   --kanban-label-lightness (.61 light / .73 dark), --kanban-label-chroma (.13 light / .11 dark),
   --kanban-column-padding (0.375rem), --kanban-header-height (2.25rem), --kanban-compact-header (2rem),
   --kanban-column-title (0.8125rem), --kanban-rail-width (2.75rem), --kanban-list-height (24rem),
   --kanban-card-padding (0.75rem), --kanban-card-radius (0.625rem), --kanban-card-gap (0.5rem),
   --kanban-anatomy-gap (0.375rem cards / 0.3125rem rows), --kanban-action-size (1.5rem), --kanban-title-size (0.84375rem),
   --kanban-id-size (0.71875rem), --kanban-meta-size (0.75rem), --kanban-avatar-size (1.25rem),
   --kanban-avatar-type (0.59375rem), --kanban-avatar-hue (assignee-derived), --kanban-avatar-face (soft hue tint),
   --kanban-avatar-ink (contrast-adjusted hue ink), --kanban-label-size (0.375rem), --kanban-label-ink (--muted-foreground),
   --kanban-row-height (2.125rem), --kanban-row-padding (--kanban-column-padding), --kanban-row-title (0.8125rem),
   --kanban-row-avatar (--kanban-avatar-size), --kanban-heading-size (1.3125rem), --kanban-eyebrow-gap (0.1875rem),
   --kanban-chrome-rest (0).
   --kanban-details-width (40rem). Set --kanban-chrome-rest to 1 to keep card actions visible. */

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
    [data-slot=kanban] {
      container: kf-kanban / inline-size;
      --kanban-card-default: var(--card);
      --kanban-accent: var(--kanban-drop-accent,var(--ring));
      --kanban-limit: var(--kanban-limit-ink,var(--destructive));
      --kanban-slot: var(--kanban-placeholder,color-mix(in oklab,var(--kanban-accent) 4%,transparent));
    }
    .dark [data-kanban-label-dot] {
      --kanban-label-default-lightness: .73;
      --kanban-label-default-chroma: .11;
    }
    .dark [data-slot=kanban], .dark [data-drag-preview][data-kanban-preview] {
      --kanban-card-default: color-mix(in oklab,var(--card) 96%,var(--foreground));
      --kanban-card-line: rgb(255 255 255/.09);
      --kanban-card-shadow: 0 0 0 1px var(--kanban-card-line);
    }
    [data-motion=springy], [data-motion=playful] { --kanban-tilt: calc(var(--kf-flourish,0) * 1.5deg); --kanban-shift-ease: var(--ease-spring); }

    /* Columns: a quiet well; the cards are the keys that sit in it. */
    [data-slot=kanban-viewport] { --kanban-single-column: 0; scrollbar-width: thin; }
    [data-slot=kanban-column] {
      flex: 0 0 min(var(--kanban-column-width,18rem), 100%);
      order: var(--kanban-column-order,0);
      --kanban-well: var(--kanban-column-face,color-mix(in oklab,var(--muted) 36%,var(--background)));
      background: var(--kanban-well);
      transition: flex-basis calc(240ms*var(--kf-speed,1)) var(--ease-house);
    }
    .dark [data-slot=kanban-column] { --kanban-well: var(--kanban-column-face,color-mix(in oklab,var(--muted) 38%,var(--background))); }
    [data-slot=kanban][data-dragging]:not([data-card-drag]) [data-slot=kanban-column][data-drop-state=valid] {
      box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-accent) 28%,transparent);
    }
    [data-slot=kanban-column][data-drop-state=blocked] [data-slot=kanban-column-body] { opacity: .6; }
    [data-slot=kanban] [data-slot=kanban-column][data-drop-state=blocked],
    [data-slot=kanban] [data-slot=kanban-column][data-drop-state=blocked] * { cursor: not-allowed; }
    [data-slot=kanban][data-windowed] [data-slot=kanban-column] {
      content-visibility: auto;
      contain-intrinsic-block-size: var(--kanban-list-height,24rem);
    }
    [data-slot=kanban-column][data-collapsed] { flex-basis: var(--kanban-rail-width,2.75rem); }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-header] { flex-direction: column; align-items: center; padding-block: .25rem; gap: .5rem; }
    [data-slot=kanban-column-title] { animation: kf-kanban-horizontal calc(240ms*var(--kf-speed,1)) var(--ease-house); }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-title] {
      writing-mode: vertical-rl;
      animation-name: kf-kanban-vertical;
    }
    @keyframes kf-kanban-horizontal { from { opacity: 0; } }
    @keyframes kf-kanban-vertical { from { opacity: 0; } }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-actions] { margin: 0; flex-direction: column; }
    [data-slot=kanban-column][data-collapsed] [data-kanban-header-extra] { display: none; }

    /* Header chrome waits for intent: the grip and collapse show on hover, focus, or touch. */
    [data-slot=kanban-column-header] [data-kanban-intent] { opacity: 0; pointer-events: none; transition: opacity calc(120ms*var(--kf-speed,1)) var(--ease-house); }
    [data-slot=kanban-column-header]:hover [data-kanban-intent], [data-slot=kanban-column-header]:focus-within [data-kanban-intent],
    [data-slot=kanban-column-header] [data-kanban-intent]:has([data-open]) { opacity: 1; pointer-events: auto; }

    /* Counts: full is a quiet weight step; over the limit takes the destructive ink. */
    [data-slot=kanban-column-count] { color: var(--kanban-count-ink,var(--muted-foreground)); transition: color calc(140ms*var(--kf-speed,1)) var(--ease-house); }
    [data-slot=kanban-column-count] [data-slot=roll-digit][data-digit] {
      transition-duration: calc((160ms + 120ms * var(--kf-flourish,0)) * var(--kf-speed,1));
    }
    [data-slot=kanban-column-count][data-wip=full] { color: var(--foreground); font-weight: 600; }
    [data-slot=kanban-column-count][data-wip=over] {
      color: var(--kanban-limit);
      font-weight: 600;
    }

    /* The reason a drop is over or blocked, said next to the count it is about. */
    [data-slot=kanban-column-reason] {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows calc(140ms*var(--kf-speed,1)) var(--ease-house), opacity calc(140ms*var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-column-reason][data-open] {
      grid-template-rows: 1fr;
      opacity: 1;
      transition-duration: calc(220ms*var(--kf-speed,1));
    }
    [data-slot=kanban-column-reason] > span {
      overflow: hidden;
      min-height: 0;
    }
    [data-slot=kanban-column-reason] > span > span {
      display: block;
      margin: 0 .5rem .375rem;
      font-size: var(--kanban-reason-size,.78125rem);
      line-height: 1.35;
      font-weight: 500;
      color: var(--kanban-limit);
    }

    [data-slot=kanban-column-reason][data-tone=notice] > span > span {
      color: var(--muted-foreground);
    }
    [data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-reason] {
      position: absolute;
      z-index: 3;
      inset-block-start: .25rem;
      inset-inline-start: 100%;
      inline-size: max-content;
      max-inline-size: 13rem;
      pointer-events: none;
    }

    /* Cards */
    [data-slot=kanban-card] {
      background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
      padding: var(--kanban-card-padding,.75rem);
      box-shadow: var(--kanban-card-shadow,0 0 0 1px rgb(0 0 0/.06),0 1px 2px rgb(0 0 0/.04));
      transition: box-shadow calc(140ms*var(--kf-speed,1)) var(--ease-house), opacity calc(140ms*var(--kf-speed,1)) var(--ease-house), background-color calc(140ms*var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban] [data-slot=kanban-card]:not([data-dragging]):hover {
      box-shadow: 0 0 0 1px rgb(0 0 0/.08), 0 2px 6px -2px rgb(0 0 0/.12);
    }
    .dark [data-slot=kanban] [data-slot=kanban-card]:not([data-dragging]):hover {
      box-shadow: 0 0 0 1px rgb(255 255 255/.15);
    }
    [data-slot=kanban-card][data-selected] {
      box-shadow: inset 0 0 0 1.5px var(--kanban-accent), 0 1px 2px rgb(0 0 0/.06) !important;
    }
    [data-slot=kanban-card] [data-kanban-chrome] {
      opacity: var(--kanban-chrome-rest,0);
      pointer-events: none;
      transition: opacity calc(120ms*var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-card]:is(:hover,:focus-within,[data-selected]) [data-kanban-chrome],
    [data-slot=kanban][data-selecting] [data-slot=kanban-card-select][data-kanban-chrome],
    [data-slot=kanban][data-always-chrome] [data-kanban-chrome],
    [data-slot=kanban-card] [data-kanban-chrome]:has([data-open],[aria-expanded=true]) { opacity: 1; pointer-events: auto; }

    /* A card being dragged leaves its slot behind; a keyboard move lifts it where it is. */
    /* The place a card left looks exactly like the slot it can land in, so it reads as "it goes here". */
    [data-slot=kanban-card]:is([data-dragging=pointer],[data-dragging=keyboard][data-kanban-lifted]) {
      background: var(--kanban-source-face,var(--kanban-slot));
      box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-accent) 35%,transparent) !important;
      outline: none;
      border-color: transparent;
    }
    [data-slot=kanban-card][data-dragging=pointer] > * { visibility: hidden; }
    /* A card lifted from the keyboard leaves the same slot; its handle stays focusable under the copy. */
    [data-slot=kanban-card][data-kanban-lifted] > * { opacity: 0; }
    [data-slot=kanban-card][data-dragging=keyboard] {
      z-index: 2;
      outline: 2px solid var(--kanban-accent);
      outline-offset: -2px;
      box-shadow: 0 2px 6px -2px rgb(0 0 0/.1), 0 14px 30px -10px rgb(0 0 0/.24) !important;
    }
    .dark [data-slot=kanban-card][data-dragging=keyboard] {
      box-shadow: 0 14px 30px -10px rgb(0 0 0/.75) !important;
    }
    [data-slot=kanban-card][data-dragging=keyboard] [data-slot=kanban-card-handle]:focus-visible { outline: none; box-shadow: none; }

    /* Room-making: the cards after the aimed slot step down by the dragged cards' height, and the
       slot shows where the card will land. Transitions run only while a drag is live, so the commit
       lands without a second jump. */
    [data-slot=kanban] {
      --kanban-drop-room: calc(var(--kanban-drop-size,4.5rem) + var(--kanban-card-gap,.5rem) * var(--kanban-drop-count,1));
      --kanban-slot-size: var(--kanban-preview-size,4.5rem);
      --kanban-slot-tail: calc(var(--kanban-drop-room) - var(--kanban-slot-size));
    }
    [data-slot=kanban][data-card-drag] [data-slot=kanban-card] {
      transition: transform calc(260ms*var(--kf-speed,1)) var(--kanban-shift-ease,var(--ease-house)), opacity calc(140ms*var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-card][data-drop-after] { transform: translateY(var(--kanban-drop-room)); }
    [data-slot=kanban-card][data-drop-shift=back] { transform: translateY(calc(-1 * var(--kanban-drop-room))); }
    [data-slot=kanban-list][data-drop-within] > [data-slot=kanban-card]:is([data-dragging=pointer],[data-kanban-lifted]),
    [data-slot=kanban-card][data-drop-away]:is([data-dragging=pointer],[data-kanban-lifted]) { opacity: 0; }
    [data-slot=kanban][data-card-drag] [data-slot=kanban-list] {
      transition: padding-block-end calc(220ms*var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-list][data-drop-open]:not([data-windowed],[data-drop-within]) { padding-block-end: var(--kanban-drop-room); }
    [data-slot=kanban-card][data-drop-before]::before, [data-slot=kanban-list][data-drop-end]::after {
      content: "";
      position: absolute;
      inset-inline: 0;
      block-size: var(--kanban-slot-size);
      border-radius: var(--kanban-card-radius,.625rem);
      background: var(--kanban-slot);
      box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-accent) 35%,transparent);
      pointer-events: none;
      animation: kf-kanban-slot calc(200ms*var(--kf-speed,1)) var(--ease-house) both;
    }
    [data-slot=kanban-card][data-drop-before]::before { inset-block-end: calc(100% + var(--kanban-slot-tail)); }
    [data-slot=kanban-list][data-drop-end]::after { inset-block-end: calc(var(--kanban-slot-tail) - var(--kanban-card-gap,.5rem)); }
    @keyframes kf-kanban-slot { from { opacity: 0; } }

    /* Windowed lists keep their rows absolutely placed. */
    [data-slot=kanban-list][data-windowed] { block-size: var(--kanban-list-size); display: block; }
    [data-slot=kanban-list][data-windowed][data-drop-open]:not([data-drop-within]) { block-size: calc(var(--kanban-list-size) + var(--kanban-drop-room)); }
    [data-slot=kanban-list][data-drop-open] + [data-slot=kanban-empty] { display: none; }
    [data-slot=kanban]:not([data-card-drag]) [data-slot=kanban-list][data-windowed] > [data-slot=kanban-card] { contain: layout paint style; }
    [data-slot=kanban-list][data-windowed] > [data-slot=kanban-card] {
      position: absolute;
      inset-inline: 0;
      inset-block-start: var(--kanban-card-offset);
      contain: layout style;
    }
    [data-slot=kanban-drop-indicator][data-drop-end]::before { content: none; }

    /* Compact density: single-line rows in lanes. */
    [data-slot=kanban][data-density=compact] { --kanban-card-gap: 0px; }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-list] { gap: 0; }

    /* The card in the hand: its own face, lifted onto a sheet shadow. A little tilt only in the
       springy and playful motion styles. */
    [data-drag-preview][data-kanban-preview=card] {
      color: var(--kanban-card-ink,var(--card-foreground));
      background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
      box-shadow: 0 0 0 1px rgb(0 0 0/.07), 0 2px 6px -2px rgb(0 0 0/.1), 0 18px 36px -12px rgb(0 0 0/.3);
      scale: 1.02;
      rotate: var(--kanban-tilt,0deg);
      cursor: grabbing;
      animation: kf-kanban-lift calc(180ms*var(--kf-speed,1)) var(--ease-spring) both;
    }
    .dark [data-drag-preview][data-kanban-preview=card] {
      box-shadow: 0 0 0 1px rgb(255 255 255/.1), inset 0 1px 0 rgb(255 255 255/.08), 0 18px 36px -12px rgb(0 0 0/.8);
    }
    [data-drag-preview][data-kanban-preview-keyboard] { outline: 2px solid var(--kanban-accent,var(--ring)); outline-offset: -1px; cursor: default; }
    [data-drag-preview][data-kanban-preview=card] [data-kanban-chrome] { opacity: 0; }
    @keyframes kf-kanban-lift { from { scale: 1; rotate: 0deg; } }
    [data-drag-preview][data-kanban-preview-stack]::after {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      border-radius: inherit;
      background: inherit;
      box-shadow: 0 0 0 1px rgb(0 0 0/.07), 0 8px 18px -10px rgb(0 0 0/.25);
      translate: 5px 6px;
      rotate: var(--kanban-tilt,0deg);
    }
    [data-kanban-preview-count] {
      position: absolute;
      inset-block-start: -.5rem;
      inset-inline-end: -.5rem;
      min-inline-size: 1.375rem;
      block-size: 1.375rem;
      padding-inline: .375rem;
      display: grid;
      place-items: center;
      border-radius: 99px;
      background: var(--primary);
      color: var(--primary-foreground);
      font-size: 11px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      box-shadow: 0 1px 2px rgb(0 0 0/.25);
    }
    [data-drag-preview][data-kanban-preview=column] {
      padding: .5rem .75rem;
      font-size: 13px;
      font-weight: 600;
      border-radius: .625rem;
      background: var(--popover);
      color: var(--popover-foreground);
      box-shadow: 0 0 0 1px rgb(0 0 0/.06), 0 12px 32px -8px rgb(0 0 0/.18);
    }
    /* Demo anatomy stays opt-in, so composed cards can keep their own contents. */
    [data-agent-preview-content]:has([data-kanban-triage]) { min-block-size: 0; }
    [data-kanban-board-header] h2 {
      margin-block-start: var(--kanban-eyebrow-gap,.1875rem);
      font-size: var(--kanban-heading-size,1.3125rem);
      line-height: 1.18;
    }
    /* A card found by ID flashes once, so the eye lands on it after the column scrolls. */
    [data-slot=kanban-card][data-kanban-found] {
      animation: kf-kanban-found calc(1400ms * var(--kf-speed,1)) var(--ease-house) both;
    }
    @keyframes kf-kanban-found {
      0%, 35% { box-shadow: 0 0 0 2px var(--kanban-accent), 0 0 0 6px color-mix(in oklab,var(--kanban-accent) 16%,transparent); }
    }
    @media (prefers-reduced-motion: reduce) {
      [data-slot=kanban-card][data-kanban-found] { animation-duration: 1ms; outline: 2px solid var(--kanban-accent); outline-offset: -2px; }
    }
    [data-kanban-find] [data-invalid] { box-shadow: 0 0 0 1px var(--destructive); }
    [data-kanban-eyebrow] {
      color: var(--kanban-count-ink,var(--muted-foreground));
      font-size: var(--kanban-meta-size,.75rem);
      font-weight: 500;
    }
    [data-kanban-status-icon] {
      color: var(--kanban-count-ink,var(--muted-foreground));
      position: relative;
      display: inline-flex;
      flex: none;
    }
    [data-kanban-status-icon][data-shipped] { color: var(--kanban-success,oklch(.62 .16 150)); }
    [data-kanban-header-actions] [data-slot=kanban-add-trigger] { width: var(--kanban-action-size,1.5rem); padding: 0; }
    [data-kanban-header-actions] [data-slot=button], [data-kanban-card-actions] [data-slot=button] { width: var(--kanban-action-size,1.5rem); height: var(--kanban-action-size,1.5rem); }
    [data-kanban-header-actions] button[data-open], [data-kanban-card-actions] button[data-open] { background: var(--accent); }

    [data-kanban-ticket] { cursor: pointer; }
    [data-kanban-id] {
      color: var(--kanban-count-ink,var(--muted-foreground));
      font-size: var(--kanban-id-size,.71875rem);
      font-weight: 500;
      line-height: 1.3;
      font-variant-numeric: tabular-nums;
    }
    [data-kanban-ticket] [data-kanban-detail] {
      display: block;
      width: 100%;
      border-radius: .125rem;
      color: inherit;
      text-align: start;
      cursor: pointer;
      text-wrap: pretty;
    }
    [data-kanban-ticket]:not([data-dragging]):has([data-kanban-detail]:focus-visible) {
      outline: 2px solid var(--kanban-accent);
      outline-offset: -2px;
    }
    [data-kanban-ticket] [data-kanban-detail]:focus-visible { outline: none; }
    [data-kanban-ticket] > [data-slot=kanban-card-select] {
      position: absolute;
      inset-block-start: calc(var(--kanban-card-padding,.75rem) - .25rem);
      inset-inline-start: calc(var(--kanban-card-padding,.75rem) - .25rem);
    }
    [data-kanban-ticket] > [data-kanban-card-actions] {
      position: absolute;
      z-index: 1;
      inset-block-start: calc(var(--kanban-card-padding,.75rem) - .25rem);
      inset-inline-end: calc(var(--kanban-card-padding,.75rem) - .25rem);
    }
    [data-kanban-ticket]:has(> [data-slot=kanban-card-select]):is(:hover,:focus-within,[data-selected]) [data-kanban-id],
    [data-slot=kanban][data-selecting] [data-kanban-ticket]:has(> [data-slot=kanban-card-select]) [data-kanban-id] {
      padding-inline-start: var(--kanban-action-size,1.5rem);
    }
    [data-kanban-label-dot] {
      --kanban-dot-lightness: var(--kanban-label-lightness,var(--kanban-label-default-lightness,.61));
      --kanban-dot-chroma: var(--kanban-label-chroma,var(--kanban-label-default-chroma,.13));
      display: inline-block;
      flex: none;
      width: var(--kanban-label-size,.375rem);
      height: var(--kanban-label-size,.375rem);
      border-radius: 100%;
      background: var(--kanban-label-ink,var(--muted-foreground));
    }
    [data-kanban-label-dot=payments] { --kanban-label-ink: var(--kanban-payments-ink,oklch(from var(--chart-1,var(--ring)) var(--kanban-dot-lightness) var(--kanban-dot-chroma) h)); }
    [data-kanban-label-dot=delivery] { --kanban-label-ink: var(--kanban-delivery-ink,oklch(from var(--chart-2,var(--ring)) var(--kanban-dot-lightness) var(--kanban-dot-chroma) h)); }
    [data-kanban-label-dot=receipts] { --kanban-label-ink: var(--kanban-receipts-ink,oklch(from var(--chart-3,var(--ring)) var(--kanban-dot-lightness) var(--kanban-dot-chroma) calc(h + 55))); }
    [data-kanban-label-dot=taxes] { --kanban-label-ink: var(--kanban-taxes-ink,oklch(from var(--chart-4,var(--ring)) var(--kanban-dot-lightness) var(--kanban-dot-chroma) h)); }
    [data-kanban-label-dot=cart] { --kanban-label-ink: var(--kanban-cart-ink,oklch(from var(--chart-5,var(--ring)) var(--kanban-dot-lightness) var(--kanban-dot-chroma) calc(h - 90))); }
    [data-kanban-due] { font-size: var(--kanban-id-size,.71875rem); }
    [data-kanban-due][data-overdue], [data-kanban-move-projection][data-over] { color: var(--kanban-limit-ink,var(--destructive)); }
    [data-kanban-due][data-overdue] > svg { color: var(--muted-foreground); }
    [data-kanban-assignee] {
      --avatar-face: var(--kanban-avatar-face,oklch(.93 .04 var(--kanban-avatar-hue,263)));
      --avatar-ink: var(--kanban-avatar-ink,oklch(.46 .105 var(--kanban-avatar-hue,263)));
      margin-inline-start: auto;
      width: var(--kanban-avatar-size,1.25rem);
      height: var(--kanban-avatar-size,1.25rem);
      flex: none;
      font-size: var(--kanban-avatar-type,.59375rem);
    }
    .dark [data-kanban-assignee] {
      --avatar-face: var(--kanban-avatar-face,oklch(.33 .05 var(--kanban-avatar-hue,263)));
      --avatar-ink: var(--kanban-avatar-ink,oklch(.81 .085 var(--kanban-avatar-hue,263)));
    }
    [data-kanban-assignee] > * { font-size: inherit; font-weight: 600; }
    [data-kanban-foot-add] { margin-block-start: var(--kanban-card-gap,.5rem); }
    [data-slot=kanban-empty] + [data-kanban-foot-add] { margin-block-start: 0; }
    [data-slot=kanban-column]:not(:hover):not(:focus-within) [data-kanban-foot-add] { opacity: .7; }

    [data-kanban-add-column] {
      position: relative;
      flex: 0 0 var(--kanban-rail-width,2.75rem);
      padding-block-start: var(--kanban-column-padding,.375rem);
    }
    [data-kanban-add-column][data-editing] { flex-basis: min(var(--kanban-column-width,18rem),100%); }
    [data-kanban-add-column] > button { display: flex; inline-size: 100%; block-size: var(--kanban-header-height,2.25rem); }
    [data-kanban-new-column-label] {
      position: absolute;
      inset-block-start: calc(var(--kanban-column-padding,.375rem) + var(--kanban-header-height,2.25rem));
      inset-inline-end: 0;
      white-space: nowrap;
      font-size: var(--kanban-meta-size,.75rem);
      opacity: 0;
      pointer-events: none;
    }
    [data-kanban-add-column] > button:is(:hover,:focus-visible) [data-kanban-new-column-label] { opacity: 1; }
    [data-kanban-composer] {
      background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
      padding: var(--kanban-card-padding,.75rem);
      border-radius: var(--kanban-card-radius,.625rem);
      box-shadow: var(--kanban-card-shadow,0 0 0 1px rgb(0 0 0/.06),0 1px 2px rgb(0 0 0/.04));
      margin-block: var(--kanban-card-gap,.5rem);
    }
    [data-kanban-composer]:has(textarea:focus-visible) {
      outline: 1px solid var(--kanban-accent);
      outline-offset: -1px;
    }
    [data-kanban-composer] textarea {
      font-size: var(--kanban-title-size,.84375rem);
      font-weight: 500;
      padding-inline: 0;
      padding-block: .125rem;
    }
    [data-kanban-details] { --dialog-width: var(--kanban-details-width,40rem); }
    [data-kanban-save] {
      width: fit-content;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: .375rem;
      padding: .25rem .5rem;
      border-radius: var(--kanban-card-radius,.625rem);
      background: var(--muted);
    }
    [data-slot=kanban-bulk-actions] > [data-slot=toolbar] {
      max-inline-size: 100%;
      background: var(--popover);
      color: var(--popover-foreground);
      animation: kf-kanban-bulk calc(220ms*var(--kf-speed,1)) var(--ease-spring) both;
    }
    @keyframes kf-kanban-bulk { from { opacity: 0; translate: 0 8px; } }
    [data-kanban-mobile-aim] { display: none; }
    [data-slot=kanban-column-count][data-kanban-picker-count] { font-size: inherit; line-height: inherit; }
    [data-slot=kanban-column-count][data-kanban-picker-count]:not([data-wip=over]) { color: inherit; }

    [data-slot=kanban][data-density=compact] [data-slot=kanban-column] {
      background: transparent;
      border-inline-end: 1px solid var(--border);
      border-radius: 0;
    }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-column-header] { min-height: var(--kanban-compact-header,2rem); }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-card]:not([data-dragging=pointer]),
    [data-drag-preview][data-kanban-density=compact][data-kanban-preview=card] [data-kanban-id] { background: transparent; }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-card] {
      border-radius: 0;
      box-shadow: none;
      border-block-end: 1px solid var(--border);
    }
    [data-slot=kanban][data-density=compact] [data-slot=kanban-card]:not([data-dragging]):is(:hover,:focus-within,[data-selected]) { background: var(--accent); box-shadow: none !important; }
    :is([data-slot=kanban][data-density=compact], [data-drag-preview][data-kanban-density=compact]) [data-slot=kanban-card-cover] { display: none; }
    [data-slot=kanban][data-density=compact] [data-kanban-ticket], [data-drag-preview][data-kanban-density=compact][data-kanban-ticket] {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: var(--kanban-anatomy-gap,.3125rem);
      min-height: var(--kanban-row-height,2.125rem);
      padding: 0 var(--kanban-row-padding,var(--kanban-column-padding,.375rem));
    }
    [data-slot=kanban][data-density=compact] [data-kanban-ticket] :is([data-slot=kanban-card-title], [data-kanban-detail]),
    [data-drag-preview][data-kanban-density=compact] :is([data-slot=kanban-card-title], [data-kanban-detail]) {
      display: block;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: var(--kanban-row-title,.8125rem);
    }
    [data-slot=kanban][data-density=compact] [data-kanban-id] { padding-inline-start: 0 !important; }
    [data-slot=kanban][data-density=compact] [data-kanban-ticket] > [data-slot=kanban-card-select],
    [data-drag-preview][data-kanban-density=compact] > [data-slot=kanban-card-select] { position: static; opacity: 1; pointer-events: auto; }
    [data-slot=kanban][data-density=compact] [data-kanban-ticket] > [data-kanban-card-actions] {
      position: static;
      flex: none;
      order: 1;
      inline-size: 0;
      margin-inline-start: calc(-1 * var(--kanban-anatomy-gap,.3125rem));
      overflow: clip;
      opacity: 0;
    }
    @media (hover: hover) {
      [data-slot=kanban][data-density=compact] [data-kanban-ticket]:hover > [data-kanban-card-actions] {
        inline-size: auto;
        margin-inline-start: 0;
        overflow: visible;
        opacity: 1;
      }
    }
    [data-slot=kanban][data-density=compact] [data-kanban-ticket] > [data-kanban-card-actions]:is(:focus-within,:has([data-open])) {
      inline-size: auto;
      margin-inline-start: 0;
      overflow: visible;
      opacity: 1;
    }
    :is([data-slot=kanban][data-density=compact], [data-drag-preview][data-kanban-density=compact]) :is([data-kanban-card-label], [data-kanban-due]) { display: none; }
    :is([data-slot=kanban][data-density=compact], [data-drag-preview][data-kanban-density=compact]) [data-kanban-assignee] {
      width: var(--kanban-row-avatar,var(--kanban-avatar-size,1.25rem));
      height: var(--kanban-row-avatar,var(--kanban-avatar-size,1.25rem));
    }
    [data-drag-preview][data-kanban-density=compact] [data-kanban-card-actions] { display: none; }
    [data-drag-preview][data-kanban-density=compact] [data-slot=kanban-card-select] { visibility: hidden; }

    @media (pointer: coarse) {
      [data-slot=kanban-column-header] [data-kanban-intent] { opacity: 1; pointer-events: auto; }
      [data-slot=kanban-card] { -webkit-touch-callout: none; }
      [data-slot=kanban-card] [data-kanban-chrome] { opacity: 1; pointer-events: auto; }
      [data-slot=kanban][data-density=comfortable] [data-kanban-ticket] > [data-slot=kanban-card-select]:not(:focus-visible) { opacity: 0; pointer-events: none; }
      [data-slot=kanban][data-density=comfortable] [data-kanban-ticket]:not(:has(> [data-slot=kanban-card-select]:focus-visible)) [data-kanban-id] { padding-inline-start: 0; }
      [data-slot=kanban-card] [data-slot=kanban-card-handle]:not(:focus-visible) {
        inline-size: 0;
        overflow: clip;
        opacity: 0;
        pointer-events: none;
      }
      [data-kanban-key-hint] { display: none; }
    }

    @container kf-kanban style(--kanban-chrome-rest: 1) {
      [data-kanban-chrome] { pointer-events: auto; }
      [data-kanban-ticket]:has(> [data-slot=kanban-card-select]) [data-kanban-id] { padding-inline-start: var(--kanban-action-size,1.5rem); }
      [data-slot=kanban][data-density=compact] [data-kanban-ticket] > [data-kanban-card-actions] { inline-size: auto; margin-inline-start: 0; overflow: visible; opacity: 1; }
    }

    @media (prefers-reduced-motion: reduce) {
      [data-drag-preview][data-kanban-preview] { animation: none; rotate: none; scale: none; }
      [data-slot=kanban-card][data-drop-before]::before,
      [data-slot=kanban-list][data-drop-end]::after,
      [data-slot=kanban-bulk-actions] > [data-slot=toolbar] { animation: none; }
      [data-slot=kanban] :is([data-kanban-intent],[data-kanban-chrome]) { transition: none; }
    }

    @container kf-kanban (width <= 580px) {
      [data-slot=kanban-viewport] { --kanban-single-column: 1; flex-wrap: wrap; }
      [data-slot=kanban-column-picker] { display: flex; }
      [data-kanban-mobile-aim] { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
      [data-kanban-add-column], [data-kanban-add-column][data-editing] { flex-basis: 100%; padding: 0; }
      [data-kanban-add-column] > button { width: fit-content; }
      [data-kanban-add-column] > button { block-size: auto; }
      [data-kanban-new-column-label] { position: static; opacity: 1; }
      [data-slot=kanban][data-density=compact] [data-slot=kanban-column] { border-inline-end: 0; }
      [data-slot=kanban-bulk-actions] > [data-slot=toolbar] { width: calc(100% - 1rem); }
      [data-slot=kanban-bulk-actions] > [data-slot=toolbar] > span:first-child { margin-inline-end: auto; }
      [data-slot=kanban-column]:not([data-mobile-active]) { display: none; }
      [data-slot=kanban-column][data-mobile-active] { flex-basis: 100%; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-header] { flex-direction: row; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-title] { writing-mode: horizontal-tb; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-actions] { margin-inline-start: auto; flex-direction: row; }
      [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-kanban-header-extra] { display: revert; }
      [data-slot=kanban]:has(> [data-slot=kanban-column-picker]) [data-slot=kanban-column-header] :is([data-kanban-status-icon],[data-slot=kanban-column-count]) { display: none; }
      [data-slot=kanban]:has(> [data-slot=kanban-column-picker]) [data-slot=kanban-column-header] [data-slot=kanban-column-title] {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      [data-slot=kanban]:has(> [data-slot=kanban-column-picker]) [data-slot=kanban-column-header] [data-slot=kanban-column-handle]:not(:focus-visible) {
        inline-size: 0;
        margin: 0;
        overflow: clip;
        opacity: 0;
        pointer-events: none;
      }
      [data-slot=kanban][data-density=compact] [data-kanban-ticket] > [data-kanban-card-actions]:not(:focus-within,:has([data-open])) {
        inline-size: 0;
        margin-inline-start: calc(-1 * var(--kanban-anatomy-gap,.3125rem));
        overflow: clip;
        opacity: 0;
        pointer-events: none;
      }
    }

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
      animation: none;
      scale: 1;
      rotate: 0deg;
      transition: translate calc((200ms + 60ms * var(--kf-flourish,0)) * var(--kf-speed,1)) var(--kanban-settle-ease,var(--ease-house)),
        scale calc(200ms * var(--kf-speed,1)) var(--ease-house), rotate calc(200ms * var(--kf-speed,1)) var(--ease-house),
        box-shadow calc(200ms * var(--kf-speed,1)) var(--ease-house);
    }
    [data-drag-preview][data-kanban-preview][data-kanban-settling=fade] {
      opacity: 0;
      transition: opacity calc(140ms * var(--kf-speed,1)) var(--ease-house);
    }
    [data-slot=kanban-card][data-kanban-landing] { opacity: 0 !important; transition: none !important; }
    [data-slot=kanban-card][data-kanban-flip=from] {
      translate: var(--kanban-flip-x) var(--kanban-flip-y);
      transition: none !important;
    }
    [data-slot=kanban-card][data-kanban-flip=to] {
      translate: 0 0;
      transition: translate calc(240ms * var(--kf-speed,1)) var(--ease-house) !important;
    }
    [data-slot=kanban-card]:is([data-kanban-flip=enter],[data-kanban-flip=grow]) {
      animation: kf-kanban-enter calc(320ms * var(--kf-speed,1)) var(--ease-house) both;
    }
    @keyframes kf-kanban-enter { from { opacity: 0; translate: 0 6px; } }
    @supports (interpolate-size: allow-keywords) {
      [data-slot=kanban][data-density=comfortable] [data-slot=kanban-card][data-kanban-flip=grow] {
        interpolate-size: allow-keywords;
        block-size: auto;
        min-block-size: 0;
        overflow: clip;
        animation-name: kf-kanban-grow;
      }
    }
    @keyframes kf-kanban-grow {
      from { block-size: 0; padding-block: 0; opacity: 0; translate: 0 6px; }
    }
    [data-drag-preview][data-kanban-exit] {
      animation: kf-kanban-exit calc(180ms * var(--kf-speed,1)) var(--ease-house) both;
    }
    @keyframes kf-kanban-exit { to { opacity: 0; scale: .98; } }
    @media (prefers-reduced-motion: reduce) {
      [data-slot^=kanban], [data-drag-preview][data-kanban-preview] {
        transition: none !important;
        animation: none !important;
      }
    }
  }
</style>
