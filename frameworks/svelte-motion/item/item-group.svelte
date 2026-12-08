<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemGroupRoot, itemGroupClass } from "./parts"

  export type ItemGroupProps = PartProps<ComponentProps<typeof ItemGroupRoot>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemGroupProps = $props()
</script>

<ItemGroupRoot {...rest} class={cn(itemGroupClass, className)} children={content} />
