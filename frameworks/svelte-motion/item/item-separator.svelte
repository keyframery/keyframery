<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Separator as SeparatorPart } from "@ui-sdk/svelte/separator"

  export type ItemSeparatorProps = PartProps<ComponentProps<typeof SeparatorPart>>
</script>

<script lang="ts">
  /* UI SDK's Separator, drawn out from its centre as it arrives, in step with the rows around it. */

  import { cn } from "$lib/utils"
  import { itemSeparatorClass } from "./parts"

  let { class: className, ...rest }: ItemSeparatorProps = $props()
</script>

<SeparatorPart {...rest} orientation="horizontal" class={cn(itemSeparatorClass, className)} />
