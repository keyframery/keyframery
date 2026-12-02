<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { arrive, parts, press } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerAcceptProps = Omit<PartProps<ComponentProps<typeof parts.Accept>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Accepts its hunk; rises in where the decision was. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerAcceptProps = $props()

  const base = cn(press, arrive)
</script>

<parts.Accept {value} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      Accept
    {/if}
  {/snippet}
</parts.Accept>
