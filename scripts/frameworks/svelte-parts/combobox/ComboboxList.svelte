<script module lang="ts">
  import { ComboboxList as SdkComboboxList } from "@ui-sdk/svelte/combobox"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ComboboxListProps = PartProps<ComponentProps<typeof SdkComboboxList>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import ComboboxItems from "./combobox-items.svelte"

  let { class: className, children: content, ...rest }: ComboboxListProps = $props()
  const classes = @@CLASS(ComboboxList)
</script>

<SdkComboboxList {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <ComboboxItems items={state.items} />
    {/if}
  {/snippet}
</SdkComboboxList>
