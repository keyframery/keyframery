<script module lang="ts">
  import { TriggerMenu as SdkTriggerMenu, type TriggerMenuOptions } from "@ui-sdk/svelte/trigger-menu"
  import type { ComponentProps } from "svelte"
  import type { SpeedProps } from "$lib/keyframery"

  type GenericKeys = "triggers" | "onSelect"
  export type TriggerMenuProps<T = string> = Omit<ComponentProps<typeof SdkTriggerMenu>, GenericKeys>
    & Pick<TriggerMenuOptions<T>, GenericKeys> & SpeedProps
</script>

<script lang="ts" generics="T = string">
  /* @@BANNER */
  import { MotionSpeed } from "$lib/keyframery"

  let { speed, open = $bindable(), ...rest }: TriggerMenuProps<T> = $props()
</script>

<MotionSpeed {speed}>
  <SdkTriggerMenu {...rest} bind:open />
</MotionSpeed>
