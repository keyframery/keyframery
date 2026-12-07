<script lang="ts">
  import type { Snippet } from "svelte"
  import { cn } from "$lib/utils"
  let { children, class: classes }: { children: Snippet; class?: string } = $props()
</script>

<dl class={cn("grid gap-3 text-[13px]", classes)}>{@render children()}</dl>
