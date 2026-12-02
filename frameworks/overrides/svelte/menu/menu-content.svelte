<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { MenuContent as SdkContent } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { useMenuPart } from "./context"
  import MenuSheet from "./menu-sheet.svelte"

  export type MenuContentProps<Payload = unknown> = PartProps<ComponentProps<typeof SdkContent<Payload>>>
</script>

<script lang="ts" generics="Payload = unknown">
  let props: MenuContentProps<Payload> = $props()

  useMenuPart("content")
</script>

<MenuSheet {...props} />
