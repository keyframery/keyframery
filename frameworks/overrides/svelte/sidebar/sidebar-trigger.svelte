<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SidebarTriggerProps = PartProps<ComponentProps<typeof parts.Trigger>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { triggerClass } from "./parts"
  let { class: className, children: content, ...rest }: SidebarTriggerProps = $props()
</script>

<parts.Trigger {...rest} class={cn(triggerClass, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2" y="2.5" width="12" height="11" rx="2.5" /><path d="M6.5 2.5v11" />
      </svg>
    {/if}
  {/snippet}
</parts.Trigger>
