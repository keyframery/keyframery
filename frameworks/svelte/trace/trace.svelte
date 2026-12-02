<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { TraceRoot, traceClass } from "./parts"

  type OwnProps = { speed?: Speed }

  export type TraceProps = Omit<PartProps<ComponentProps<typeof TraceRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A trace: the steps an assistant or a job went through, one line each. Lines rise in one after another. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, style, speed, ...rest }: TraceProps = $props()
  const readSpeed = useSpeed(() => speed)
</script>

<TraceRoot {...rest} style={withSpeedStyle(style, readSpeed())} class={cn(traceClass, className)} children={content} />

<style>
  :global {
    /* kf-trace: the keyframes this part animates with (React's <style href="kf-trace">), shipped with the component. */
    @keyframes kf-trace-row{from{opacity:0;translate:0 8px;filter:blur(4px)}}@keyframes kf-trace-shimmer{from{background-position:100% 0}to{background-position:0% 0}}@keyframes kf-trace-tick{from{stroke-dashoffset:1}}@keyframes kf-trace-pop{from{scale:0.4;opacity:0}}
  }
</style>
