<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ComboboxList } from "@ui-sdk/svelte/combobox"

  export type FilterListProps = PartProps<ComponentProps<typeof ComboboxList>>
</script>

<script lang="ts">
  /* The options. One highlight glides between them (the combobox's own list motion). */
  import { cn } from "$lib/utils"
  import { comboboxList } from "./primitive"
  let { class: className, children: content, ...rest }: FilterListProps = $props()
  const base = cn(
    comboboxList,
    "max-h-[min(calc(var(--list-height,100vh)-56px),17rem)] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 outline-none",
    "group-has-[[data-slot=combobox-empty][data-empty]]/content:hidden",
    "before:rounded-[8px] before:bg-accent",
  )
</script>

<ComboboxList {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</ComboboxList>
