<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { bodyClass, TableBodyPart } from "./parts"

  export type TableBodyProps = PartProps<ComponentProps<typeof TableBodyPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TableBodyProps = $props()
</script>

<TableBodyPart {...rest} class={cn(bodyClass, className)} children={content} />
