<script lang="ts">
  /* The calendar opens these popovers itself, so move focus in once they show: to the current day, or the first box. */
  import type { Snippet } from "svelte"

  let { children }: { children: Snippet } = $props()
  let box: HTMLDivElement | null = $state(null)
  $effect(() => {
    const frame = requestAnimationFrame(() => {
      const find = (selector: string) => box?.querySelector<HTMLElement>(selector)
      ;(find('[data-slot="calendar-day"][tabindex="0"]') ?? find('[role="checkbox"]'))?.focus()
    })
    return () => cancelAnimationFrame(frame)
  })
</script>

<div bind:this={box} class="contents">{@render children()}</div>
