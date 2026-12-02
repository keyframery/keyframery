<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { Collapsible } from "@ui-sdk/svelte/collapsible"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { parts } from "./parts"

  type OpenChange = NonNullable<ComponentProps<typeof Collapsible>["onOpenChange"]>
  export type ReasoningProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, "children"> & SpeedProps & {
    /** Open while the model is thinking. */
    streaming?: boolean
    /** Close when thinking ends unless the reader toggled the disclosure. */
    autoClose?: boolean
    defaultOpen?: boolean
    open?: boolean
    onOpenChange?: (open: boolean, details?: Parameters<OpenChange>[1]) => void
    children?: Snippet
  }
</script>

<script lang="ts">
  import { setContext, untrack } from "svelte"
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { ReasoningContext, rootClass } from "./parts"

  let {
    streaming = false, duration, speed, defaultOpen = false, open, autoClose = true, onOpenChange,
    class: className, children: content, ...rest
  }: ReasoningProps = $props()
  let automatic = $state(untrack(() => streaming || defaultOpen))
  let previousStreaming = untrack(() => streaming)
  let chosen = $state<boolean>()

  setContext(ReasoningContext, () => streaming)

  $effect(() => {
    const current = streaming
    if (current === previousStreaming) return
    previousStreaming = current
    untrack(() => {
      const next = current || (autoClose && chosen === undefined ? false : automatic)
      if (current) chosen = undefined
      if (next !== automatic) {
        automatic = next
        onOpenChange?.(next)
      }
    })
  })
</script>

<MotionSpeed {speed}>
  <parts.Root {...rest} {streaming} {duration} class={cn(rootClass, className)}>
    <Collapsible
      open={open ?? chosen ?? automatic}
      onOpenChange={(next, details) => {
        chosen = next
        onOpenChange?.(next, details)
      }}
    >
      {@render content?.()}
    </Collapsible>
  </parts.Root>
</MotionSpeed>
<style>
  :global {
    /* kf-reasoning: the keyframes this part animates with (React's <style href="kf-reasoning">), shipped with the component. */
    @keyframes kf-reasoning-shimmer{from{background-position:100% 0}to{background-position:0% 0}}
  }
</style>
