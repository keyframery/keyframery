<script module lang="ts">
  import type { ClassValue } from "svelte/elements"

  export type RollProps = { text: string; class?: ClassValue }
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"

  let { text, class: className }: RollProps = $props()
  const digits = Array.from({ length: 10 }, (_, digit) => digit)
  const classes = @@CLASS(Roll,1)
  const digitClasses = "flex flex-col transition-[translate] duration-[calc(500ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!"
</script>

<span class="sr-only">{text}</span>
<span data-slot="roll" aria-hidden="true" class={cn(classes, className)}>
  {#each text.split("") as char, index (text.length - index)}
    {#if /\d/.test(char)}
      <span style:--d={Number(char)} class={digitClasses}>
        {#each digits as digit (digit)}
          <span class="h-[1lh]">{digit}</span>
        {/each}
      </span>
    {:else}
      <span>{char}</span>
    {/if}
  {/each}
</span>
