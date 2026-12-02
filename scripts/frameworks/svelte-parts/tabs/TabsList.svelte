<script lang="ts" module>
  import { TabsList as TabsListPart } from "@ui-sdk/svelte/tabs"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type TabsListProps = PartProps<ComponentProps<typeof TabsListPart>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { mirrorLabels } from "$lib/label-copies"
  import { cn } from "$lib/utils"
  import TabsIndicator from "./tabs-indicator.svelte"

  let { class: className, children: content, ...rest }: TabsListProps = $props()
  const list = @@CLASS(TabsList,0,orig)
  const clip = @@CLASS(TabsList,2,orig)
  const row = @@CLASS(TabsList,3,orig)
  const labels = mirrorLabels("tabs-list", "tabs-tab", @@CONST(ui/tabs, tabBox))
</script>

<TabsListPart {...rest} class={cn(list, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
    <TabsIndicator>
      <span class={clip}>
        <span class={row} inert {@attach labels}></span>
      </span>
    </TabsIndicator>
  {/snippet}
</TabsListPart>
