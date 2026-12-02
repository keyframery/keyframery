<script module lang="ts">
  import { Menu as SdkMenu } from "@ui-sdk/svelte/menu"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type MenuProps = PartProps<ComponentProps<typeof SdkMenu>>
</script>

<script lang="ts">
  import { setContext } from "svelte"
  import MenuSheet from "./_menu-sheet.svelte"
  import { menubarDataKey, type MenubarData } from "./context"

  let { children, items, open = $bindable(), ...rest }: MenuProps = $props()
  let placed = $state(0)
  setContext<MenubarData>(menubarDataKey, {
    get items() { return items },
    place() {
      placed += 1
      return () => { placed -= 1 }
    },
  })
</script>

<SdkMenu {...rest} bind:open {items}>
  {@render children?.()}
  {#if items && placed === 0}
    <MenuSheet />
  {/if}
</SdkMenu>
