<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import type { ItemSize, ItemVariant } from "$lib/components/keyframery/core/item-core"
  import { itemClass, ItemRoot } from "./parts"

  type OwnProps = { variant?: ItemVariant; size?: ItemSize; speed?: Speed }

  export type ItemProps = Omit<PartProps<ComponentProps<typeof ItemRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One row of content. Use a render snippet to render it as a link or a button. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, variant, size, speed, ...rest }: ItemProps = $props()
  const readSpeed = useSpeed(() => speed)

</script>

<ItemRoot {...rest} {variant} {size} style={withSpeedStyle(style, readSpeed())} class={cn(itemClass, className)} children={content} />

<style>
  :global {
    /* kf-item: the keyframes this part animates with (React's <style href="kf-item">), shipped with the component. */
    @keyframes kf-item-in{from{opacity:0;translate:0 10px;filter:blur(5px)}}@keyframes kf-item-image{from{opacity:0;scale:1.12;filter:blur(8px)}}@keyframes kf-item-line{from{scale:0 1}}
  }
</style>
