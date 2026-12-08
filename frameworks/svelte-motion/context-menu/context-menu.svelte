<script module lang="ts">
  import type { MenuProps } from "../menu"

  export type ContextMenuProps = MenuProps
</script>

<script lang="ts">
  import { setContext } from "svelte"
  import { Menu as SdkMenu } from "@ui-sdk/svelte/menu"
  import { MotionSpeed } from "$lib/keyframery"
  import { menuSharedKey, type MenuShared } from "../menu/context"
  import MenuSheet from "../menu/menu-sheet.svelte"
  import { contextTheme } from "./classes"

  let { speed, presentation = "auto", items, children, open = $bindable(), ...rest }: ContextMenuProps = $props()
  const placed = $state({ content: 0, trigger: 0, context: 0 })
  setContext<MenuShared>(menuSharedKey, {
    get items() { return items },
    get fromPointer() { return placed.context > 0 && placed.trigger === 0 },
    register(kind) {
      placed[kind] += 1
      return () => { placed[kind] -= 1 }
    },
  })
</script>

<MotionSpeed {speed}>
  <SdkMenu {...rest} bind:open {presentation} {items}>
    {@render children?.()}
    {#if items && placed.content === 0}
      <MenuSheet class={contextTheme} />
    {/if}
  </SdkMenu>
</MotionSpeed>
