<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorDescriptionProps = $props()
</script>

<parts.Description {...props} />
