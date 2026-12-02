<script module lang="ts">
  import { ToastRegion as SdkToastRegion } from "@ui-sdk/svelte/toast"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type ToastRegionProps = PartProps<ComponentProps<typeof SdkToastRegion>> & SpeedProps
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import { speedValue, withSpeedStyle } from "$lib/keyframery"
  import Toast from "./toast.svelte"
  import ToastAction from "./toast-action.svelte"
  import ToastClose from "./toast-close.svelte"
  import ToastDescription from "./toast-description.svelte"
  import ToastIcon from "./toast-icon.svelte"
  import ToastTitle from "./toast-title.svelte"

  let { class: className, children: content, speed, style, ...rest }: ToastRegionProps = $props()
  const classes = @@CLASS(ToastRegion)
</script>

<SdkToastRegion {...rest} style={withSpeedStyle(style, speedValue(speed))} class={cn(classes, className)}>
  {#snippet children(item, handle)}
    {#if content}
      {@render content(item, handle)}
    {:else}
      <Toast>
        <ToastIcon type={item.type} />
        <div class="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
          <ToastTitle />
          <ToastDescription />
        </div>
        {#if item.action}<ToastAction />{/if}
        {#if item.dismissible !== false}<ToastClose />{/if}
      </Toast>
    {/if}
  {/snippet}
</SdkToastRegion>
