<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorSummaryProps = PartProps<ComponentProps<typeof Summary>>
</script>

<script lang="ts">
  import { Summary } from "./parts"

  let { ...props }: RichTextEditorSummaryProps = $props()
</script>

<Summary {...props} />
