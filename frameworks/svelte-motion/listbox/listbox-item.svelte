<script module lang="ts">
  import { ListboxItem as SdkItem, type ListboxItemProps as ValueProps } from "@ui-sdk/svelte/listbox"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ListboxItemProps<T = string> = Omit<PartProps<ComponentProps<typeof SdkItem>>, "value"> & Pick<ValueProps<T>, "value">
</script>

<script lang="ts" generics="T = string">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: ListboxItemProps<T> = $props()
</script>

<SdkItem {...rest} class={cn("hover:[anchor-name:--kf-hl] data-highlighted:[anchor-name:--kf-hl] group-has-[[data-slot=listbox-item]:hover]/kf-lb:data-highlighted:not-hover:[anchor-name:none] group/item relative flex min-h-[var(--listbox-row-height,2rem)] shrink-0 cursor-default items-center gap-2 rounded-[var(--listbox-item-radius,8px)] px-2 py-1.5 leading-4 text-[color:var(--listbox-ink,var(--foreground))] outline-none select-none data-disabled:cursor-not-allowed data-disabled:text-muted-foreground/60 group-data-readonly/listbox:cursor-default [[data-has-icons]_&:not([data-has-icon])]:ps-8", className)} />
