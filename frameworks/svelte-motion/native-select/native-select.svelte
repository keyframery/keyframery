<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import type { NativeSelectOptions } from "$lib/components/keyframery/core/native-select-core"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import NativeSelectControl from "./native-select-control.svelte"

  export type NativeSelectProps = NativeSelectOptions &
    Omit<PartProps<ComponentProps<typeof NativeSelectControl>>, keyof NativeSelectOptions> &
    SpeedProps & {
      /** Classes for the wrapper, selected-value display and chevron. */
      wrapperClassName?: string
      valueClassName?: string
      iconClassName?: string
      /** Custom content for the chevron. */
      icon?: Snippet
    }
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import NativeSelectIcon from "./native-select-icon.svelte"
  import NativeSelectRoot from "./native-select-root.svelte"
  import NativeSelectValue from "./native-select-value.svelte"
  import { field, iconLook, rootMotion, valueLook, wrapperLook } from "./parts"

  let {
    value = $bindable(), defaultValue, onValueChange, size, disabled, invalid, speed,
    wrapperClassName, valueClassName, iconClassName, icon, class: className, ...rest
  }: NativeSelectProps = $props()
</script>

<MotionSpeed {speed}>
  <NativeSelectRoot bind:value {defaultValue} {onValueChange} {size} {disabled} {invalid} class={cn(rootMotion, wrapperLook, wrapperClassName)}>
    <NativeSelectControl {...rest} class={cn(field, className)} />
    <NativeSelectValue class={cn(valueLook, valueClassName)} />
    <NativeSelectIcon class={cn(iconLook, iconClassName)}>
      {#snippet children(state)}
        {#if icon}
          {@render icon()}
        {:else}
          {#key state.changes}
            <span class={cn("grid place-items-center", state.changes > 0 && "animate-[kf-native-select-dip_calc(420ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)] motion-reduce:animate-none")}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
              </svg>
            </span>
          {/key}
        {/if}
      {/snippet}
    </NativeSelectIcon>
  </NativeSelectRoot>
</MotionSpeed>
<style>
  :global {
    /* kf-native-select: the keyframes this part animates with (React's <style href="kf-native-select">), shipped with the component. */
    @keyframes kf-native-select-in{from{opacity:0;translate:0 .75em;filter:blur(3px)}}@keyframes kf-native-select-out{to{opacity:0;translate:0 -.75em;filter:blur(3px)}}@keyframes kf-native-select-dip{40%{translate:0 3px}}
  }
</style>
