<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorPreviewProps = PartProps<ComponentProps<typeof parts.Preview>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { cn } from "$lib/utils"
  import { highlightPreview } from "./editor-ui"

  let { class: className, children: content, ...props }: RichTextEditorPreviewProps = $props()
</script>

<parts.Preview {...props} class={cn("kf-editor-text", className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#key state.html}
        <div use:highlightPreview data-agent-hidden="" data-agent-secret="">{@html state.html}</div>
      {/key}
    {/if}
  {/snippet}
</parts.Preview>
