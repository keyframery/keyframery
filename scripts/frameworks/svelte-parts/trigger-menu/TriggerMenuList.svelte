<script module lang="ts">
  import { TriggerMenuList as SdkTriggerMenuList } from "@ui-sdk/svelte/trigger-menu"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type TriggerMenuListProps = PartProps<ComponentProps<typeof SdkTriggerMenuList>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import TriggerMenuItems from "./trigger-menu-items.svelte"

  let { class: className, children: content, ...rest }: TriggerMenuListProps = $props()
  const classes = @@CLASS(TriggerMenuList)
</script>

<SdkTriggerMenuList {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <TriggerMenuItems items={state.items} />
    {/if}
  {/snippet}
</SdkTriggerMenuList>
