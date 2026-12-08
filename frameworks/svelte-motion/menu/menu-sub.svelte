<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuSub as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"

  export type MenuSubProps = PartProps<ComponentProps<typeof SdkPart>>
</script>

<script lang="ts">
  let { open = $bindable(), ...rest }: MenuSubProps = $props()
</script>

<SdkPart {...rest} bind:open />
