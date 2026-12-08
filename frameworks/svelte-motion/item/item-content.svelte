<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemContentPart, itemContentClass } from "./parts"

  export type ItemContentProps = PartProps<ComponentProps<typeof ItemContentPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemContentProps = $props()
</script>

<ItemContentPart {...rest} class={cn(itemContentClass, className)} children={content} />
