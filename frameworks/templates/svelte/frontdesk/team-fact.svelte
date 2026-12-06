<script lang="ts">
  import type { Snippet } from "svelte"
  let { label, children }: { label: string | Snippet; children: Snippet } = $props()
</script>

<div class="grid min-w-0 grid-cols-[minmax(6.5rem,40%)_minmax(0,1fr)] items-baseline gap-3">
  <dt class="text-muted-foreground">{#if typeof label === "function"}{@render label()}{:else}{label}{/if}</dt>
  <dd class="min-w-0 font-medium wrap-anywhere">{@render children()}</dd>
</div>
