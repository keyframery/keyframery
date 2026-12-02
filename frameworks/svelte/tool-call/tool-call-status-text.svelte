<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, statusClass } from "./parts"

  export type ToolCallStatusTextProps = PartProps<ComponentProps<typeof parts.Status>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { statusLabels } from "$lib/components/keyframery/core/tool-call-core"
  import { statusLabelClass } from "./parts"

  let { class: className, children: content, ...rest }: ToolCallStatusTextProps = $props()

</script>

<parts.Status {...rest} class={cn(statusClass, className)}>
  {#snippet children(state)}
    {#key state.status}
      <span class={statusLabelClass}>
        {#if content}{@render content(state)}{:else}{statusLabels[state.status]}{/if}
      </span>
    {/key}
  {/snippet}
</parts.Status>
