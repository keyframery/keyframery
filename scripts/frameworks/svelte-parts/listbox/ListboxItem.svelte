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

<SdkItem {...rest} class={cn(@@CLASS(ListboxItem,0), className)} />
