<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorTablePickerProps = PartProps<ComponentProps<typeof parts.TablePicker>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorTablePickerProps = $props()
</script>

<parts.TablePicker {...props} />
