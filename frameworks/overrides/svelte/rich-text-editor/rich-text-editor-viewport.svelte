<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorViewportProps = PartProps<ComponentProps<typeof parts.Viewport>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { cn } from "$lib/utils"
  import { highlightPreview } from "./editor-ui"

  let { class: className, children: content, ...props }: RichTextEditorViewportProps = $props()
</script>

<parts.Viewport {...props} class={cn("kf-editor-text", className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if !state.ready && state.html}
      {#key state.html}
        <div use:highlightPreview class="kf-editor-server" role="document" data-agent-hidden="" data-agent-secret="">{@html state.html}</div>
      {/key}
    {/if}
  {/snippet}
</parts.Viewport>
