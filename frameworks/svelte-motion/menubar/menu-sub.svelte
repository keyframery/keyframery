<script module lang="ts">
  import { MenuSub as SdkMenuSub } from "@ui-sdk/svelte/menu"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type MenuSubProps = PartProps<ComponentProps<typeof SdkMenuSub>>
</script>

<script lang="ts">
  let { open = $bindable(), ...rest }: MenuSubProps = $props()
</script>

<SdkMenuSub {...rest} bind:open />
