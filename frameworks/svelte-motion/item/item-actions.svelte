<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemActionsPart, itemActionsClass } from "./parts"

  export type ItemActionsProps = PartProps<ComponentProps<typeof ItemActionsPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemActionsProps = $props()
</script>

<ItemActionsPart {...rest} class={cn(itemActionsClass, className)} children={content} />
