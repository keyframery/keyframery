<script module lang="ts">

  type OwnProps = { text: string; class?: string }

  export type RollProps = OwnProps
</script>

<script lang="ts">
  /* Roll: every digit is a column of 0 to 9 that slides to its value on a spring. Positions are keyed
     from the right, so a new leading digit is added instead of everything shifting. */

  import { cn } from "$lib/utils"

  let { class: className, text }: RollProps = $props()

  const chars = $derived(text.split("").map((c, i, all) => ({ c, key: all.length - i, digit: /\d/.test(c) })))
  const digits = Array.from({ length: 10 }, (_, d) => d)
</script>

<span class="sr-only">{text}</span><span data-roll="" aria-hidden="true" class={cn('inline-flex h-[1lh] overflow-hidden whitespace-pre tabular-nums', className)}>
  {#each chars as ch (ch.key)}
    {#if ch.digit}
      <span
        style={`--d: ${Number(ch.c)}`}
        class="flex flex-col transition-[translate] duration-[calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!"
      >
        {#each digits as d (d)}
          <span class="h-[1lh]">{d}</span>
        {/each}
      </span>
    {:else}
      <span>{ch.c}</span>
    {/if}
  {/each}
</span>
