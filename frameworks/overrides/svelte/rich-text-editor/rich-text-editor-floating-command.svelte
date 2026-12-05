<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorFloatingCommandProps = PartProps<SdkPartProps<"button", StateOf<typeof richTextEditor, "floating-command">>> & {
    value: string
    "aria-description"?: string
  }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { richTextEditor } from "$lib/components/keyframery/core/rich-text-editor-core"

  let { value, ...props }: RichTextEditorFloatingCommandProps = $props()
  const part = usePart(richTextEditor, "floating-command", () => ({ value }))
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
