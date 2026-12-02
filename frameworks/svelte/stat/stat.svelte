<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import { statParts } from "./parts"

  export type StatProps = PartProps<ComponentProps<typeof statParts.Root>> & SpeedProps
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import "./stat.css"

  import { partMotion, statClass } from "./parts"
  import Roll from "./roll.svelte"

  let { class: className, speed, children: content, ...rest }: StatProps = $props()
</script>

<MotionSpeed {speed}>
  <statParts.Root {...rest} class={cn(statClass, className)}>
    {#snippet children(state)}
      {#if content}
        {@render content(state)}
      {:else}
        <statParts.Label class={partMotion}>
          {#snippet children(state)}{state.label}{/snippet}
        </statParts.Label>
        <statParts.Value class={partMotion}>
          {#snippet children(state)}<Roll text={state.text} />{/snippet}
        </statParts.Value>
        <statParts.Delta class={partMotion}>
          {#snippet children(state)}
            <span class="sr-only">{state.words}</span><span aria-hidden="true">{state.trend === "up" ? "+" : state.trend === "down" ? "−" : ""}</span><span aria-hidden="true"><Roll text={state.text} /></span>
          {/snippet}
        </statParts.Delta>
      {/if}
    {/snippet}
  </statParts.Root>
</MotionSpeed>
