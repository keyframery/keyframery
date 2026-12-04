<script lang="ts">
  import { type State } from "./store.svelte"
  import { addressLines } from "./documents"

  let { state }: { state: State } = $props()
  const muted = "text-muted-foreground print:text-neutral-500"

  const s = $derived(state.settings)
</script>

<div class="flex flex-col gap-0.5">
  <span class="text-[17px] leading-tight font-semibold tracking-tight">{s.name}</span>
  <span class={muted}>{s.legalName}</span>
  {#each addressLines(s.address) as line}
    <span class={muted}>
      {line}
    </span>
  {/each}
  <span class={muted}>
    {s.email} · {s.phone}
  </span>
</div>
