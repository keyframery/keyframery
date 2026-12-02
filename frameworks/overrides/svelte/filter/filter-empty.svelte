<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ComboboxEmpty } from "@ui-sdk/svelte/combobox"

  export type FilterEmptyProps = PartProps<ComponentProps<typeof ComboboxEmpty>>
</script>

<script lang="ts">
  /* What the list says when nothing matches. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: FilterEmptyProps = $props()
</script>

<ComboboxEmpty {...rest} class={cn('hidden px-3 py-6 text-center text-[13px] text-muted-foreground data-empty:block', className)}>
  {#snippet children(state)}
    {@render content?.(state)}
  {/snippet}
</ComboboxEmpty>
