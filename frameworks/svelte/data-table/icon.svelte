<script lang="ts">
  import { cn } from "$lib/utils"
  import { icons } from "./icons"

  let { name, class: className }: { name: keyof typeof icons; class?: string } = $props()
  const icon = $derived(icons[name])
</script>

<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class={cn("lucide", icon[0], className)} aria-hidden="true">
  {#each icon[1] as [tag, attributes], i (i)}<svelte:element this={tag} {...attributes} />{/each}
</svg>
