<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { arrive, parts, press } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerRejectProps = Omit<PartProps<ComponentProps<typeof parts.Reject>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Rejects its hunk; rises in where the decision was. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerRejectProps = $props()

  const base = cn(press, arrive)
</script>

<parts.Reject {value} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      Reject
    {/if}
  {/snippet}
</parts.Reject>
