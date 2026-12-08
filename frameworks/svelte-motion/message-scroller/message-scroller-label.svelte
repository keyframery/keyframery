<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type MessageScrollerLabelProps = PartProps<ComponentProps<typeof parts.Label>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, children: content, ...rest }: MessageScrollerLabelProps = $props()
</script>

<parts.Label {...rest} class={cn(className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}
    {:else if state.unread}
      <span class="sr-only">{state.unread}</span><span aria-hidden="true" class="inline-flex h-[1em] overflow-hidden leading-none tabular-nums">
        {#each String(Math.min(99, state.unread)).split("").reverse() as digit, index (index)}
          <span style={`--d: ${digit}; order: ${-index}`} class="flex flex-col transition-[translate] duration-[calc(500ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1em)] motion-reduce:transition-none">
            {#each Array.from({ length: 10 }, (_, d) => d) as d (d)}<span class="h-[1em]">{d}</span>{/each}
          </span>
        {/each}
        {state.unread > 99 ? "+" : ""}
      </span> new {state.unread === 1 ? "message" : "messages"}
    {:else}Jump to latest{/if}
  {/snippet}
</parts.Label>
