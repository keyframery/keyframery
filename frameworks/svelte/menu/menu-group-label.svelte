<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuGroupLabel as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuGroupLabelProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "px-2 pt-1.5 pb-1 text-[11px] leading-4 font-medium text-muted-foreground select-none [[data-has-icons]>&]:ps-8 [[data-has-icons]>[role=group]>&]:ps-8"
</script>

<script lang="ts">
  let { class: className, ...rest }: MenuGroupLabelProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
