<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { footerClass, TableFooterPart } from "./parts"

  export type TableFooterProps = PartProps<ComponentProps<typeof TableFooterPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TableFooterProps = $props()
</script>

<TableFooterPart {...rest} class={cn(footerClass, className)} children={content} />
