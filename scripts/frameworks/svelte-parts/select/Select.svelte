<script module lang="ts">
  import { Select as SdkSelect } from "@ui-sdk/svelte/select"
  import type { ComponentProps } from "svelte"
  import type { SpeedProps } from "$lib/keyframery"

  export type SelectProps<T = string, Multiple extends boolean | undefined = false> =
    ComponentProps<typeof SdkSelect<T, Multiple>> & SpeedProps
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
  }: SelectProps<T, Multiple> = $props()
  const SelectPart = SdkSelect<T, Multiple>
  // Reassemble the SDK's discriminated union after destructuring its bindable props.
  const sdkProps = $derived({ ...rest, presentation, value, open, query, children } as ComponentProps<typeof SelectPart>)
</script>

<MotionSpeed {speed}>
  <SelectPart {...sdkProps} bind:value bind:open bind:query />
</MotionSpeed>
