<script lang="ts" module>
  import { SegmentedControlItem as SegmentedControlItemPart } from "@ui-sdk/svelte/segmented-control"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SegmentedControlItemProps = PartProps<ComponentProps<typeof SegmentedControlItemPart>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { rememberSegmentClass } from "$lib/label-copies"
  import { cn } from "$lib/utils"
  @@MOVES(SegmentedControlItem)

  let { class: className, ...rest }: SegmentedControlItemProps = $props()
  const item = @@CLASS(SegmentedControlItem,0,orig)
</script>

<SegmentedControlItemPart {...rest} @@ATTACH class={cn(item, className)} {@attach rememberSegmentClass(className)} />
