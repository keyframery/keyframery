<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireProgressProps = PartProps<ComponentProps<typeof parts.Progress>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { progressClass } from "./parts"
  let { class: className, children: content, ...rest }: QuestionnaireProgressProps = $props()
</script>

<parts.Progress {...rest} class={cn(progressClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <span class="inline-flex">
        Question&nbsp;<span class="inline-flex h-[1lh] overflow-hidden align-top tabular-nums">
          <span class="sr-only">{state.current}</span>
          {#each String(state.current).split("") as digit, index (index)}
            <span aria-hidden="true" style={`--d: ${digit}`} class="flex flex-col [translate:0_calc(var(--d)*-1lh)] transition-[translate] duration-[calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring motion-reduce:transition-none">
              {#each Array.from({ length: 10 }, (_, d) => d) as d (d)}<span class="h-[1lh]">{d}</span>{/each}
            </span>
          {/each}
        </span>&nbsp;of {state.total}
      </span>
    {/if}
  {/snippet}
</parts.Progress>
