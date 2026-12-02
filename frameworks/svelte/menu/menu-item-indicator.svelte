<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuItemIndicator as SdkIndicator } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuItemIndicatorProps = PartProps<ComponentProps<typeof SdkIndicator>>

  const baseClass = "[&_:is(path,polyline)]:[stroke-dasharray:24] [&_:is(path,polyline)]:[stroke-dashoffset:24] [&_:is(path,polyline)]:transition-[stroke-dashoffset] [&_:is(path,polyline)]:duration-[calc(260ms*var(--kf-speed,1)*var(--kf-flourish,1))] [&_:is(path,polyline)]:ease-house data-checked:[&_:is(path,polyline)]:[stroke-dashoffset:0] data-checked:[&_:is(path,polyline)]:delay-[calc(100ms*var(--kf-speed,1)*var(--kf-flourish,1))] data-checked:[&_:is(path,polyline)]:starting:[stroke-dashoffset:24] group-data-starting-style/kf-menu:[&_:is(path,polyline)]:[stroke-dashoffset:24]! motion-reduce:[&_:is(path,polyline)]:transition-none order-last ms-auto flex size-4 shrink-0 items-center justify-center ps-0 [&>svg]:size-4"
</script>

<script lang="ts">
  let { class: className, children: content, keepMounted = true, ...rest }: MenuItemIndicatorProps = $props()
</script>

<SdkIndicator {...rest} {keepMounted} class={cn(baseClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-4">
        <path d="m3.5 8.5 3 3 6-7" />
      </svg>
    {/if}
  {/snippet}
</SdkIndicator>
