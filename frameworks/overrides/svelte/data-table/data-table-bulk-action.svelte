<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ToolbarButton } from "$lib/components/keyframery/toolbar"

  type OwnProps = { tone?: "destructive"; label?: string
    icon?: Snippet
  }

  export type DataTableBulkActionProps = Omit<PartProps<ComponentProps<typeof ToolbarButton>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One action in the bulk bar: an `#icon` slot and a `label` (the label folds away on a narrow container and stays
     for screen readers). `tone="destructive"` for one that removes. A default slot replaces both. */
  import { cn } from "$lib/utils"

  let { children: content, tone, label, icon, ...rest }: DataTableBulkActionProps = $props()
</script>

<ToolbarButton
  title={label}
  {...rest}
  class={cn(
        'px-2 text-foreground not-data-disabled:hover:text-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground',
        tone === 'destructive' && 'text-destructive not-data-disabled:hover:text-destructive data-kf-toolbar-hl:text-destructive [&_svg]:text-destructive',
        typeof rest.class === 'string' ? rest.class : undefined,
      )}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {@render icon?.()}
      <span class="@max-[34rem]/data-table:sr-only">{label}</span>
    {/if}
  {/snippet}
</ToolbarButton>
