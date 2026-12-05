<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EditorCommandPartProps = PartProps<SdkPartProps<"button", StateOf<typeof richTextEditor, "command">>> & {
    value: string
    "aria-description"?: string
  }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { richTextEditor } from "$lib/components/keyframery/core/rich-text-editor-core"

  let { value, ...props }: EditorCommandPartProps = $props()
  const part = usePart(richTextEditor, "command", () => ({ value }))
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
