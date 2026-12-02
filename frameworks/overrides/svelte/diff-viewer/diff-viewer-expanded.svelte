<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerExpandedProps = Omit<PartProps<ComponentProps<typeof parts.Expanded>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* An opened fold: grows from the fold row's height (`--diff-fold-height`) to its lines, which fade in. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerExpandedProps = $props()

  const base = cn(
    "grid grid-rows-[1fr] starting:grid-rows-[0fr] starting:min-h-[var(--diff-fold-height,2rem)]",
    "transition-[grid-template-rows,min-height] duration-[calc(380ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
  )
</script>

<parts.Expanded {value} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    <div
      data-slot="diff-viewer-expanded-lines"
      class="min-h-0 overflow-hidden opacity-100 transition-opacity delay-[calc(60ms*var(--kf-speed,1))] duration-[calc(320ms*var(--kf-speed,1))] ease-house starting:opacity-0 motion-reduce:transition-none"
    >
      {@render content?.(state)}
    </div>
  {/snippet}
</parts.Expanded>
