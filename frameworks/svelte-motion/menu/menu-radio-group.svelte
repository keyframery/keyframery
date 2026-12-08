<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuRadioGroup as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"

  export type MenuRadioGroupProps = PartProps<ComponentProps<typeof SdkPart>>
</script>

<script lang="ts">
  let { value = $bindable(), ...rest }: MenuRadioGroupProps = $props()
</script>

<SdkPart {...rest} bind:value />
