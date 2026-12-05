<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorUploadStatusProps = PartProps<ComponentProps<typeof parts.UploadStatus>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorUploadStatusProps = $props()
</script>

<parts.UploadStatus {...props} />
