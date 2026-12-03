<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorInsertTriggerProps = PartProps<ComponentProps<typeof parts.InsertTrigger>>
</script>

<script lang="ts">
  import { parts, commandMotion } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...props }: RichTextEditorInsertTriggerProps = $props()
</script>

<parts.InsertTrigger {...props} class={cn("kf-editor-key", commandMotion, className)}>
  {#snippet children(state)}{#if content}{@render content(state)}{:else}Insert{/if}{/snippet}
</parts.InsertTrigger>
