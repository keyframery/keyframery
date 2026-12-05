<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorLabelProps = PartProps<ComponentProps<typeof parts.Label>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorLabelProps = $props()
</script>

<parts.Label {...props} />
