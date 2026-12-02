<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import type { ItemMediaVariant } from "$lib/components/keyframery/core/item-core"
  import { ItemMediaPart, itemMediaClass } from "./parts"

  type OwnProps = { variant?: ItemMediaVariant }

  export type ItemMediaProps = Omit<PartProps<ComponentProps<typeof ItemMediaPart>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, variant, ...rest }: ItemMediaProps = $props()
</script>

<ItemMediaPart {...rest} {variant} class={cn(itemMediaClass, className)} children={content} />
