<script lang="ts">
// Send with a shortcut
// `submitShortcut="mod+enter"` runs `onSubmit` on ⌘ Enter or Ctrl Enter, for chat and comment boxes.

import { Textarea } from "$lib/components/keyframery/textarea"

let sent = $state.raw<string[]>([])

function setSent(next: typeof sent | ((previous: typeof sent) => typeof sent)) {
  sent = typeof next === "function" ? next(sent) : next
}

let text = $state("")

function setText(next: typeof text | ((previous: typeof text) => typeof text)) {
  text = typeof next === "function" ? next(text) : next
}
</script>

<div class="flex w-full max-w-[320px] flex-col gap-2">
  <ul class="space-y-1 text-[13px]">
    {#each sent as m, i (i)}
      <li class="rounded-[10px] bg-muted px-3 py-2">{m}</li>
    {/each}
  </ul>
  <Textarea aria-label="Comment" placeholder="Write a comment, then press ⌘ Enter" value={text} onValueChange={setText} submitShortcut="mod+enter" onSubmit={() => {
          if (text.trim()) setSent((s) => [...s, text.trim()])
          setText("")
        }} />
</div>
