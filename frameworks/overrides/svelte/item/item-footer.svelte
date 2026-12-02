<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemFooterPart, itemFooterClass } from "./parts"

  export type ItemFooterProps = PartProps<ComponentProps<typeof ItemFooterPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemFooterProps = $props()
</script>

<ItemFooterPart {...rest} class={cn(itemFooterClass, className)} children={content} />
