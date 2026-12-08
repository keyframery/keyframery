<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorMentionOptionProps = PartProps<SdkPartProps<"div", StateOf<typeof richTextEditor, "mention-option">>> & { value: string; label?: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { richTextEditor } from "$lib/components/keyframery/core/rich-text-editor-core"

  let { value, label, ...props }: RichTextEditorMentionOptionProps = $props()
  const part = usePart(richTextEditor, "mention-option", () => ({ value, label }))
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
