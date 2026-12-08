<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { attachmentsMotion, PromptComposerAttachmentsPart } from "./parts"

  export type PromptComposerAttachmentsProps = PartProps<ComponentProps<typeof PromptComposerAttachmentsPart>>
</script>

<script lang="ts">
  /* The row of files above the text. It opens to its height when the first file arrives and closes
     as the last one leaves, so the text below moves instead of jumping. Put the files inside. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: PromptComposerAttachmentsProps = $props()
</script>

<PromptComposerAttachmentsPart {...rest} class={cn(attachmentsMotion, className)}>
  {#snippet children(state)}
    <div class="min-h-0 overflow-hidden">
      {@render content?.(state)}
    </div>
  {/snippet}
</PromptComposerAttachmentsPart>
