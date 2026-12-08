<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ComboboxSeparator } from "@ui-sdk/svelte/combobox"

  export type FilterSeparatorProps = PartProps<ComponentProps<typeof ComboboxSeparator>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: FilterSeparatorProps = $props()
</script>

<ComboboxSeparator {...rest} class={cn('-mx-1.5 my-1.5 h-px bg-border', className)} />
