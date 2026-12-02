<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ItemHeaderPart, itemHeaderClass } from "./parts"

  export type ItemHeaderProps = PartProps<ComponentProps<typeof ItemHeaderPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ItemHeaderProps = $props()
</script>

<ItemHeaderPart {...rest} class={cn(itemHeaderClass, className)} children={content} />
