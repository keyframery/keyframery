<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/keyframery/tooltip"

  type TriggerAttributes = Parameters<NonNullable<ComponentProps<typeof TooltipTrigger>["render"]>>[0]["props"]
</script>

<script lang="ts">
  import { KbdCombo } from "$lib/components/keyframery/kbd"

  let { label, shortcut, trigger }: { label: string; shortcut?: string; trigger: Snippet<[TriggerAttributes]> } = $props()
</script>

<Tooltip delay={420}>
  <TooltipTrigger class="kf-editor-tooltip-trigger">
    {#snippet render({ props })}
      {@render trigger(props)}
    {/snippet}
  </TooltipTrigger>
  <TooltipContent class="kf-editor-tooltip" side="bottom">
    {label}{#if shortcut}<KbdCombo class="kf-editor-shortcut" keys={shortcut.toLowerCase().split("+")} aria-hidden="true" />{/if}
  </TooltipContent>
</Tooltip>
