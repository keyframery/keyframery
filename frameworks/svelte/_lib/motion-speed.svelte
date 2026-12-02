<script lang="ts">
  import type { Snippet } from "svelte"
  import { speedValue, useSpeed, type SpeedProps } from "./keyframery"

  let { speed, children }: SpeedProps & { children?: Snippet } = $props()
  useSpeed(() => speed)
  const value = $derived(speedValue(speed))
</script>

{#if value !== undefined}
  <span data-slot="speed" style:display="contents" style:--kf-speed={value}>
    {@render children?.()}
  </span>
{:else}
  {@render children?.()}
{/if}
