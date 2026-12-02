<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import type { MarkerVariant } from "$lib/components/keyframery/core/marker-core"
  import { MarkerRoot, markerLook, markerMotion } from "./parts"

  type OwnProps = {
    /** `"separator"` draws a rule on each side of the content, `"border"` a rule under it. */
    variant?: MarkerVariant
    /** Reads the marker out when its text changes, as a status. */
    live?: boolean
    /** The work the marker names is still going on. */
    pending?: boolean
    speed?: Speed
  }

  export type MarkerProps = Omit<PartProps<ComponentProps<typeof MarkerRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A short line in a stream of content: plain, between two hairlines (`separator`), or over one (`border`). */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, variant, live, pending, speed, ...rest }: MarkerProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<MarkerRoot
  {...rest}
  {variant}
  {live}
  {pending}
  style={withSpeedStyle(style, readSpeed())}
  class={cn(markerMotion, markerLook, className)}
 children={content} />

<style>
  :global {
    /* kf-marker: the keyframes this part animates with (React's <style href="kf-marker">), shipped with the component. */
    @keyframes kf-marker-in{from{opacity:0;translate:0 6px;filter:blur(4px)}}@keyframes kf-marker-pop{from{opacity:0;scale:0.5}}@keyframes kf-marker-line{from{scale:0 1}}@keyframes kf-marker-sweep{from{background-position:100% 0}to{background-position:0 0}}
  }
</style>
