<script lang="ts">
  import { RichTextEditor, RichTextEditorCommand, RichTextEditorLabel, RichTextEditorViewport,
    type DocumentV1, type RichTextEditorProps } from "$lib/components/keyframery/rich-text-editor"

  let value = $state.raw<DocumentV1 | string>({
    version: 1, type: "doc", blocks: [{ type: "paragraph", content: [] }],
  })
  let expanded = $state(false)

  const options = {
    label: "Dispatch update", layout: "document", speed: "slow",
    onValueChange(_value, details) {
      if (details.reason === "paste") details.cancel()
    },
  } satisfies RichTextEditorProps

  // @ts-expect-error Rich Text Editor accepts only composer or document layouts.
  void ({ layout: "sheet" } satisfies RichTextEditorProps)
</script>

<RichTextEditor {...options} bind:value bind:expanded>
  <RichTextEditorLabel>Dispatch update</RichTextEditorLabel>
  <RichTextEditorCommand value="bold" aria-label="Bold">Bold</RichTextEditorCommand>
  <RichTextEditorViewport />
</RichTextEditor>
