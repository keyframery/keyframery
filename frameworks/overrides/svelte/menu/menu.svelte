<script module lang="ts">
  import { setContext, type ComponentProps } from "svelte"
  import { Menu as SdkMenu } from "@ui-sdk/svelte/menu"
  import { MotionSpeed, type SpeedProps, type PartProps } from "$lib/keyframery"
  import { menuSharedKey, type MenuShared } from "./context"
  import MenuSheet from "./menu-sheet.svelte"

  export type MenuProps = PartProps<ComponentProps<typeof SdkMenu>> & SpeedProps
</script>

<script lang="ts">
  let {
    speed,
    presentation = "auto",
    items,
    children,
    open = $bindable(),
    ...rest
  }: MenuProps = $props()

  // Snippets are opaque until they render. Each explicit part registers as it is created.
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
      <MenuSheet />
    {/if}
  </SdkMenu>
</MotionSpeed>
