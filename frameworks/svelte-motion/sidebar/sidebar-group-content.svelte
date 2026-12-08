<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SidebarGroupContentProps = PartProps<ComponentProps<typeof parts.GroupContent>>
</script>

<script lang="ts">
  import { CollapsiblePanel } from "@ui-sdk/svelte/collapsible"
  import { getContext } from "svelte"
  import { collapsiblePanelClass, groupKey, parts } from "./parts"

  let props: SidebarGroupContentProps = $props()
  const collapsible = getContext<(() => boolean) | undefined>(groupKey)
</script>

{#if collapsible?.()}
  <CollapsiblePanel class={collapsiblePanelClass}><parts.GroupContent {...props} /></CollapsiblePanel>
{:else}
  <parts.GroupContent {...props} />
{/if}
