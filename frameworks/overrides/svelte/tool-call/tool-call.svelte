<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { toolCall, type ToolCallOptions } from "$lib/components/keyframery/core/tool-call-core"

  export type ToolCallProps = ToolCallOptions & Omit<PartProps<SdkPartProps<"div", StateOf<typeof toolCall, "root">>>, keyof ToolCallOptions> &
    SpeedProps & {
      /** The epoch time when a running call started. */
      startedAt?: number
    }
</script>

<script lang="ts">
  import { Collapsible } from "@ui-sdk/svelte/collapsible"
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext } from "svelte"

  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  import { handleKey, rootMotion, toolCallClass } from "./parts"
  import ToolCallCard from "./tool-call-card.svelte"

  let {
    name, title, status, input, output, error, duration, open, defaultOpen, onOpenChange, openOnError, startedAt, speed,
    class: className, children: content, ...rest
  }: ToolCallProps = $props()
  const id = $props.id()
  const handle = usePrimitive(toolCall, () => ({
    id, name, title, status, input, output, error, duration, open, defaultOpen, onOpenChange, openOnError,
  }))
  setContext(toolCall, handle)
  setContext(handleKey, handle)
  const root = usePart(handle, "root")
</script>

{#snippet callContent(state: StateOf<typeof toolCall, "root">)}
  <Collapsible open={state.open} onOpenChange={(next, details) => handle.api.setOpen(next, details.event, "trigger-press")} class="contents">
    {#if content}
      {@render content(state)}
    {:else}
      <ToolCallCard {name} {title} {status} {input} {output} {error} {duration} {startedAt} />
    {/if}
  </Collapsible>
{/snippet}

<MotionSpeed {speed}>
  {#if root.present}
    <Part tag="div" part={root} props={{ ...rest, class: cn(rootMotion, toolCallClass, className), children: callContent }} />
  {/if}
</MotionSpeed>
<style>
  :global {
    /* kf-tool-call: the keyframes this part animates with (React's <style href="kf-tool-call">), shipped with the component. */
    @keyframes kf-tool-call-in{from{opacity:0;translate:0 calc(8px*var(--kf-flourish,1));filter:blur(calc(4px*var(--kf-flourish,1)))}}@keyframes kf-tool-call-shimmer{from{background-position:100% 0}to{background-position:0% 0}}@keyframes kf-tool-call-tick{from{stroke-dashoffset:1}}@keyframes kf-tool-call-pop{from{scale:calc(1 - 0.6*var(--kf-flourish,1));opacity:0}}@keyframes kf-tool-call-label{from{opacity:0;translate:0 calc(6px*var(--kf-flourish,1));filter:blur(calc(3px*var(--kf-flourish,1)))}}
  }
</style>
