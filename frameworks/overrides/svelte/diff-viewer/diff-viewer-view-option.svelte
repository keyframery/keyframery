<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import type { DiffView } from "$lib/components/keyframery/core/diff-viewer-core"
  import { parts } from "./parts"

  type OwnProps = { value: DiffView }

  export type DiffViewerViewOptionProps = Omit<PartProps<ComponentProps<typeof parts.ViewOption>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One half of the view switch: Unified or Split. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerViewOptionProps = $props()

  const base = "transition-[color,scale] duration-[calc(200ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.05*var(--kf-flourish,1))] motion-reduce:transition-none"
</script>

<parts.ViewOption {value} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {value === "split" ? "Split" : "Unified"}
    {/if}
  {/snippet}
</parts.ViewOption>
