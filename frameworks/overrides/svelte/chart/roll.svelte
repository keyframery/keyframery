<script lang="ts">
  import { cn } from "$lib/utils"

  let { text, class: className }: { text: string; class?: string } = $props()
</script>

<span class="sr-only">{text}</span><span data-roll="" aria-hidden="true" class={cn("inline-flex h-[1lh] overflow-hidden whitespace-pre tabular-nums", className)}>
  {#each text.split("") as char, i (text.length - i)}
    {#if /[0-9]/.test(char)}
      <span style={`--d: ${char}`} class="flex flex-col transition-[translate] duration-[calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!">
        {#each Array.from({ length: 10 }, (_, d) => d) as d (d)}<span class="h-[1lh]">{d}</span>{/each}
      </span>
    {:else}<span>{char}</span>{/if}
  {/each}
</span>
