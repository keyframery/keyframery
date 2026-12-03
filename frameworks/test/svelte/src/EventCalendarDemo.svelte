<script lang="ts">
  import type { Component } from "svelte"

  let { example }: { example: string } = $props()
  const examples = import.meta.glob<{ default: Component }>("../../../bench/examples/svelte/event-calendar/*.svelte")
  const load = $derived(examples[`../../../bench/examples/svelte/event-calendar/${example}.svelte`]?.())
</script>

{#await load then module}
  {#if module}
    <module.default />
  {/if}
{/await}
