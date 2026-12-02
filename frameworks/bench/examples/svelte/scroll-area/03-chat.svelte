<script lang="ts">
// Stick to the end
// `stickToEnd` keeps a chat or a log at the newest line as it grows, unless you scroll up. `ScrollAreaScrollToEnd` brings you back.

import { Button } from "$lib/components/keyframery/button"
import { ScrollArea, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaScrollToEnd, ScrollAreaThumb, ScrollAreaViewport } from "$lib/components/keyframery/scroll-area"

let lines = $state((() => Array.from({ length: 8 }, (_, i) => `Build step ${i + 1} done`))())

function setLines(next: typeof lines | ((previous: typeof lines) => typeof lines)) {
  lines = typeof next === "function" ? next(lines) : next
}
</script>

<div class="flex w-full max-w-[320px] flex-col gap-2">
  <ScrollArea stickToEnd class="h-[180px] rounded-[12px] border">
    <ScrollAreaViewport role="log" aria-label="Build log">
      <ScrollAreaContent class="p-3 font-mono text-[12px]">
        {#each lines as line, i (i)}
          <div>{line}</div>
        {/each}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar>
      <ScrollAreaThumb />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollToEnd />
  </ScrollArea>
  <Button size="sm" class="self-start" onclick={() => setLines((l) => [...l, `Build step ${l.length + 1} done`])}>Add a line</Button>
</div>
