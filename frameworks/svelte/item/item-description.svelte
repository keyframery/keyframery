<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemDescriptionPart, itemDescriptionClass } from "./parts"

  export type ItemDescriptionProps = PartProps<ComponentProps<typeof ItemDescriptionPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemDescriptionProps = $props()
</script>

<ItemDescriptionPart {...rest} class={cn(itemDescriptionClass, className)} children={content} />
