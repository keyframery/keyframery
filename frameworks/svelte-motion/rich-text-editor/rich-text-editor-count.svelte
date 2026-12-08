<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { LabelFor } from "./editor-ui"

  export type RichTextEditorCountProps = PartProps<ComponentProps<typeof parts.Count>> & {
    labelFor?: LabelFor
    locale?: string
    maxLength?: number
  }
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { defaultLabel } from "./editor-ui"

  let { children: content, labelFor = defaultLabel, locale, maxLength, ...props }: RichTextEditorCountProps = $props()

  function numberFormat(locale?: string) {
    try {
      return new Intl.NumberFormat(locale)
    } catch {
      return new Intl.NumberFormat()
    }
  }
  const format = $derived(numberFormat(locale))

  function countLabel({ counts, words, characters }: {
    counts: "none" | "words" | "characters" | "both"
    words: number
    characters: number
  }) {
    if (counts === "none") return ""
    return [
      counts !== "characters" && `${format.format(words)} ${words === 1 ? labelFor("word", "word") : labelFor("words", "words")}`,
      counts !== "words" && (maxLength
        ? `${format.format(characters)} / ${format.format(maxLength)} ${labelFor("characters", "characters")}`
        : `${format.format(characters)} ${characters === 1 ? labelFor("character", "character") : labelFor("characters", "characters")}`),
    ].filter(Boolean).join(" · ")
  }
</script>

<parts.Count {...props}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}{countLabel(state)}{/if}
  {/snippet}
</parts.Count>
