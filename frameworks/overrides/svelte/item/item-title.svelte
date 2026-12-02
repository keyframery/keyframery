<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemTitlePart, itemTitleClass } from "./parts"

  export type ItemTitleProps = PartProps<ComponentProps<typeof ItemTitlePart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemTitleProps = $props()
</script>

<ItemTitlePart {...rest} class={cn(itemTitleClass, className)} children={content} />
