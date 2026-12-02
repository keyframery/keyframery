<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuGroup as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"

  export type MenuGroupProps = PartProps<ComponentProps<typeof SdkPart>>
</script>

<script lang="ts">
  let props: MenuGroupProps = $props()
</script>

<SdkPart {...props} />
