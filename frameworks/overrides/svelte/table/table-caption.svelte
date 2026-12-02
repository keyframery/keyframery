<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { captionClass, TableCaptionPart } from "./parts"

  export type TableCaptionProps = PartProps<ComponentProps<typeof TableCaptionPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TableCaptionProps = $props()
</script>

<TableCaptionPart {...rest} class={cn(captionClass, className)} children={content} />
