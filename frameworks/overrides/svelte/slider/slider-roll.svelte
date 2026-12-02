<script lang="ts">
  let { text }: { text: string } = $props()
  const chars = $derived(text.split(""))
  const digits = Array.from({ length: 10 }, (_, digit) => digit)

  // Right-align keys so the units column keeps its animation when the number grows.
  function keyFor(char: string, index: number) {
    const column = chars.length - index
    return /\d/.test(char) ? column : column + char
  }
</script>

<span class="sr-only">{text}</span>
<span aria-hidden="true" class="inline-flex h-[1lh] overflow-hidden whitespace-pre">
  {#each chars as char, index (keyFor(char, index))}
    {#if /\d/.test(char)}
      <span class="relative inline-block">
        <span class="invisible">0</span><span
          style:--kf-d={Number(char)}
          class="absolute inset-x-0 top-0 flex flex-col [translate:0_calc(var(--kf-d)*-1lh)] transition-[translate] duration-[calc(500ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring motion-reduce:transition-none!"
        >
          {#each digits as digit (digit)}
            <span class="h-[1lh] text-center">{digit}</span>
          {/each}
        </span>
      </span>
    {:else}
      <span>{char}</span>
    {/if}
  {/each}
</span>
