<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { headerClass, TableHeaderPart } from "./parts"

  export type TableHeaderProps = PartProps<ComponentProps<typeof TableHeaderPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TableHeaderProps = $props()
</script>

<TableHeaderPart {...rest} class={cn(headerClass, className)} children={content} />
