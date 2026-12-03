<script lang="ts">
  import type { Snippet } from "svelte"
  import { cn } from "$lib/utils"

  let { label, children, class: className }: { label: string; children: Snippet; class?: string } = $props()
  const muted = "text-muted-foreground print:text-neutral-500"
</script>

<div class={cn("flex flex-col gap-0.5", className)}>
  <span class={cn("text-[10.5px] font-medium tracking-wide uppercase", muted)}>{label}</span>
  <span class="flex flex-col">{@render children()}</span>
</div>
