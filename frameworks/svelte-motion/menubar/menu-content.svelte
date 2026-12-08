<script module lang="ts">
  import { MenuContent as SdkContent } from "@ui-sdk/svelte/menu"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type MenuContentProps<Payload = unknown> = PartProps<ComponentProps<typeof SdkContent<Payload>>>
</script>

<script lang="ts" generics="Payload = unknown">
  import { getContext, onDestroy } from "svelte"
  import MenuSheet from "./_menu-sheet.svelte"
  import { menubarDataKey, type MenubarData } from "./context"

  let props: MenuContentProps<Payload> = $props()
  const unplace = getContext<MenubarData | undefined>(menubarDataKey)?.place()
  if (unplace) onDestroy(unplace)
</script>

<MenuSheet {...props} />
