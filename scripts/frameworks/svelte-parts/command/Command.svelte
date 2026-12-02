<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { Command as SdkCommand } from "@ui-sdk/svelte/command"

  export type CommandProps = PartProps<ComponentProps<typeof SdkCommand>> & SpeedProps
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import { useSpeed, speedValue, withSpeedStyle } from "$lib/keyframery"

  let { class: className, children: content, speed, style, items, autoHighlight, defaultValue,
    value = $bindable(), query = $bindable(), pages = $bindable(), ...rest }: CommandProps = $props()
  useSpeed(() => speed)
  const classes = @@CLASS(Command)

  // Data commands start without an active row. Let the SDK pick the highlight on interaction.
  const sdkValue = $derived(
    value === undefined && items !== undefined && autoHighlight === undefined && defaultValue === undefined
      ? null
      : value,
  )
</script>

<SdkCommand
  {...rest}
  {items}
  {autoHighlight}
  {defaultValue}
  bind:value={() => sdkValue, (next) => { value = next }}
  bind:query
  bind:pages
  style={withSpeedStyle(style, speedValue(speed))}
  class={cn(classes, className)}
  children={content}
/>
