<script lang="ts">
  import { cn } from "$lib/utils"

  let { src, class: className }: { src: string; class?: string } = $props()
</script>

<img {src} alt="" loading="lazy" decoding="async" class={cn("size-10 shrink-0 rounded-[8px] object-cover ring-1 ring-black/5 dark:ring-white/10", className)} />
