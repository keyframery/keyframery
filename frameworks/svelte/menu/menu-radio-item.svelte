<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuRadioItem as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuRadioItemProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "data-highlighted:[anchor-name:--kf-hl] relative flex min-h-[var(--menu-row-height,2rem)] cursor-default items-center gap-2 rounded-[var(--menu-item-radius,8px)] px-2 py-1.5 text-[13px] leading-4 outline-none select-none data-highlighted:text-[color:var(--menu-ink,var(--accent-foreground))] data-disabled:text-muted-foreground/60 data-disabled:data-highlighted:text-muted-foreground/60 [[data-has-icons]>&:not([data-has-icon])]:ps-8 [[data-has-icons]>[role=group]>&:not([data-has-icon])]:ps-8"
</script>

<script lang="ts">
  let { class: className, ...rest }: MenuRadioItemProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
