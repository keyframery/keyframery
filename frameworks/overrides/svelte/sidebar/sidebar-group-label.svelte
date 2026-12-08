<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SidebarGroupLabelProps = PartProps<ComponentProps<typeof parts.GroupLabel>>
</script>

<script lang="ts">
  import { CollapsibleTrigger } from "@ui-sdk/svelte/collapsible"
  import { getContext } from "svelte"
  import { cn } from "$lib/utils"
  import { groupKey, groupLabelMotion, groupTriggerClass, labelLook, parts } from "./parts"

  let { class: className, children: content, ...rest }: SidebarGroupLabelProps = $props()
  const collapsible = getContext<(() => boolean) | undefined>(groupKey)
</script>

{#if collapsible?.()}
  <parts.GroupLabel {...rest} class={cn(groupLabelMotion, className)}>
    {#snippet children(state)}
      <CollapsibleTrigger class={groupTriggerClass}>
        {@render content?.(state)}
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3 -rotate-90 transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-open/sidebar-group:rotate-0 motion-reduce:transition-none!">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </CollapsibleTrigger>
    {/snippet}
  </parts.GroupLabel>
{:else}
  <parts.GroupLabel {...rest} class={cn(groupLabelMotion, labelLook, className)} children={content}/>
{/if}
