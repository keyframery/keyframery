<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DiffViewerStatsProps = PartProps<ComponentProps<typeof parts.Stats>>
</script>

<script lang="ts">
  /* The +added and −removed counts. Each digit is a column of 0 to 9; the count rolls up to its value on
     mount and when it changes (× --kf-flourish). Read out as words. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DiffViewerStatsProps = $props()

  const base = cn(
    "inline-flex items-center",
    "shrink-0 gap-1.5 font-mono text-[11.5px] leading-none font-medium",
    "*:data-[slot=diff-viewer-additions]:text-[color:color-mix(in_oklab,var(--diff-add)_88%,var(--foreground))]",
    "*:data-[slot=diff-viewer-deletions]:text-[color:color-mix(in_oklab,var(--diff-del)_88%,var(--foreground))]",
  )
  const column =
    "flex flex-col [translate:0_calc(var(--d)*-1em)] starting:[translate:0_0] transition-[translate] duration-[calc(720ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring delay-[calc((180ms+var(--diff-roll-i,0)*40ms)*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:transition-none"
  const digits = Array.from({ length: 10 }, (_, digit) => digit)
</script>

{#snippet roll(value: number)}
  {@const chars = String(value).split("")}
  <span aria-hidden="true" class="inline-flex h-[1em] overflow-hidden leading-none tabular-nums">
    {#each chars as char, index (chars.length - index)}
      <span style={`--d: ${Number(char)}`} class={column}>
        {#each digits as digit (digit)}
          <span class="h-[1em]">{digit}</span>
        {/each}
      </span>
    {/each}
  </span>
{/snippet}

<parts.Stats {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <span data-slot="diff-viewer-additions" class="inline-flex items-center">+{@render roll(state.additions)}</span>
      <span data-slot="diff-viewer-deletions" class="inline-flex items-center [--diff-roll-i:1]">−{@render roll(state.deletions)}</span>
    {/if}
  {/snippet}
</parts.Stats>
