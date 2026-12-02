<script module lang="ts">
  import { Combobox as SdkCombobox } from "@ui-sdk/svelte/combobox"
  import type { ComponentProps } from "svelte"
  import type { SpeedProps } from "$lib/keyframery"

  export type ComboboxProps<T = string, Multiple extends boolean | undefined = false> =
    ComponentProps<typeof SdkCombobox<T, Multiple>> & SpeedProps
</script>

<script lang="ts" generics="T = string, Multiple extends boolean | undefined = false">
  /* @@BANNER */
  import { MotionSpeed } from "$lib/keyframery"

  let {
    children,
    speed,
    value = $bindable(),
    open = $bindable(),
    query = $bindable(),
    presentation = "auto",
    ...rest
  }: ComboboxProps<T, Multiple> = $props()
  const ComboboxPart = SdkCombobox<T, Multiple>
  // Reassemble the SDK's discriminated union after destructuring its bindable props.
  const sdkProps = $derived({ ...rest, presentation, value, open, query, children } as ComponentProps<typeof ComboboxPart>)
</script>

<MotionSpeed {speed}>
  <ComboboxPart {...sdkProps} bind:value bind:open bind:query />
</MotionSpeed>
