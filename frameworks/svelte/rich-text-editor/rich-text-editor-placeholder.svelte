<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorPlaceholderProps = PartProps<ComponentProps<typeof parts.Placeholder>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { children: content, ...props }: RichTextEditorPlaceholderProps = $props()
</script>

<parts.Placeholder {...props}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}{state.text}{/if}
  {/snippet}
</parts.Placeholder>
