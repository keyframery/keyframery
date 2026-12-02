<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, iconClass } from "./parts"

  export type ToolCallIconProps = PartProps<ComponentProps<typeof parts.Icon>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import ToolCallMarks from "./tool-call-marks.svelte"

  let { class: className, children: content, ...rest }: ToolCallIconProps = $props()

</script>

<parts.Icon {...rest} class={cn(iconClass, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}<ToolCallMarks />{/if}
  {/snippet}
</parts.Icon>
