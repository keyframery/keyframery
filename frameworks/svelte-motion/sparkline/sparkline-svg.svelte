<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, svgClass } from "./parts"

  export type SparklineSvgProps = PartProps<ComponentProps<typeof parts.Svg>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import SparklineArea from "./sparkline-area.svelte"
  import SparklineLine from "./sparkline-line.svelte"

  let { class: className, children: content, ...rest }: SparklineSvgProps = $props()
  const componentId = $props.id()
  const id = componentId.replace(/[^\w-]/g, "")

</script>

<parts.Svg {...rest} class={cn(svgClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <defs>
        <linearGradient id={id + "-fill"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style="stop-color: var(--sparkline-tone,currentColor); stop-opacity: var(--sparkline-fill-top,0.24)" />
          <stop offset="1" style="stop-color: var(--sparkline-tone,currentColor); stop-opacity: var(--sparkline-fill-bottom,0)" />
        </linearGradient>
      </defs>
      <SparklineArea fill={`url(#${id}-fill)`} />
      <SparklineLine />
    {/if}
  {/snippet}
</parts.Svg>
