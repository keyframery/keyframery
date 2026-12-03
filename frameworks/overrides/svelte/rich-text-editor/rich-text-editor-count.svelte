<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorCountProps = PartProps<ComponentProps<typeof parts.Count>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { children: content, ...props }: RichTextEditorCountProps = $props()

  function countLabel({ counts, words, characters }: {
    counts: "none" | "words" | "characters" | "both"
    words: number
    characters: number
  }) {
    if (counts === "none") return ""
    return [
      counts !== "characters" && `${words} ${words === 1 ? "word" : "words"}`,
      counts !== "words" && `${characters} ${characters === 1 ? "character" : "characters"}`,
    ].filter(Boolean).join(" · ")
  }
</script>

<parts.Count {...props}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}{countLabel(state)}{/if}
  {/snippet}
</parts.Count>
