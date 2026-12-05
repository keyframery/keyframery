<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorCommandProps = PartProps<SdkPartProps<"button", StateOf<typeof richTextEditor, "command">>> & {
    value: string
    "aria-description"?: string
  }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { richTextEditor } from "$lib/components/keyframery/core/rich-text-editor-core"
  import { cn } from "$lib/utils"
  import { commandMotion } from "./parts"

  let { value, class: className, ...rest }: RichTextEditorCommandProps = $props()
  const part = usePart(richTextEditor, "command", () => ({ value }))
</script>

{#if part.present}<Part tag="button" {part} props={{ ...rest, class: cn("kf-editor-key", commandMotion, className) }} />{/if}
