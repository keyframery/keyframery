<script module lang="ts">
  import { SelectList as SdkSelectList } from "@ui-sdk/svelte/select"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SelectListProps = PartProps<ComponentProps<typeof SdkSelectList>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import SelectItems from "./select-items.svelte"

  let { class: className, children: content, ...rest }: SelectListProps = $props()
  const classes = @@CLASS(SelectList)
</script>

<SdkSelectList {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <SelectItems items={state.items} />
    {/if}
  {/snippet}
</SdkSelectList>
