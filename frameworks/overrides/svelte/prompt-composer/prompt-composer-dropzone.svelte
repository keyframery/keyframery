<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { FileInputDropzone } from "@ui-sdk/svelte/file-input"

  export type PromptComposerDropzoneProps = PartProps<ComponentProps<typeof FileInputDropzone>>
</script>

<script lang="ts">
  /* The box: a UI SDK drop zone, so files dropped on it or pasted into the text are attached.
     It leans toward files dragged over it. */
  import { cn } from "$lib/utils"
  import { dropzoneMotion } from "./parts"

  let { class: className, children: content, ...rest }: PromptComposerDropzoneProps = $props()
</script>

<FileInputDropzone data-composer-part="box" {...rest} class={cn(dropzoneMotion, className)} children={content} />
