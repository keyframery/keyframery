<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { arrive, parts, press } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerUndoProps = Omit<PartProps<ComponentProps<typeof parts.Undo>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Takes the hunk's decision back. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerUndoProps = $props()

  const base = cn(press, arrive)
</script>

<parts.Undo {value} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      Undo
    {/if}
  {/snippet}
</parts.Undo>
