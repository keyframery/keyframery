<script module lang="ts">
  import type { EditorCommandPartProps } from "./editor-command-part.svelte"

  export type RichTextEditorCommandProps = EditorCommandPartProps
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import EditorCommandPart from "./editor-command-part.svelte"
  import { commandMotion } from "./parts"

  let { class: className, ...props }: RichTextEditorCommandProps = $props()
</script>

<EditorCommandPart {...props} class={cn("kf-editor-key", commandMotion, className)} />
