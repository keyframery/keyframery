<script module lang="ts">
  import { Listbox as SdkListbox, type ListboxOptions, type ListboxValue } from "@ui-sdk/svelte/listbox"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type ListboxProps<T = string, Multiple extends boolean | undefined = false> =
    Omit<PartProps<ComponentProps<typeof SdkListbox>>, keyof ListboxOptions> & ListboxOptions<T, Multiple> & SpeedProps
</script>

<script lang="ts" generics="T = string, Multiple extends boolean | undefined = false">
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { classes } from "./classes"
  import ListboxItems from "./listbox-items.svelte"

  let { speed, class: className, style, children: content, value = $bindable(), ...rest }: ListboxProps<T, Multiple> = $props()
  let ready = $state(false)
  useSpeed(() => speed)

  // Keep the React readiness gate, including its initial selected check animation in Springy.
  $effect(() => {
    const timer = setTimeout(() => { ready = true }, 150)
    return () => clearTimeout(timer)
  })
</script>

<SdkListbox
  {...rest}
  bind:value={() => value, (next) => { value = next as ListboxValue<T, Multiple> }}
  data-kf-ready={ready || undefined}
  class={cn(classes, className)}
  style={withSpeedStyle(style, speedValue(speed))}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <ListboxItems items={state.items} />
    {/if}
  {/snippet}
</SdkListbox>

<style>
:global {
/* The keyframes and registered properties this component uses (React: <style href="…"> in the component). */
/* kf-listbox-pop */
@keyframes kf-pop-in{from{scale:0.6}}
}
</style>
