<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanEditorProps = PartProps<SdkPartProps<"form", StateOf<typeof kanban, "editor">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: KanbanEditorProps = $props()
  const part = usePart(kanban, "editor")
  const elementProps = $derived({ ...rest, class: cn(partClasses["editor"], className) })
</script>

{#if part.present}<Part tag="form" {part} props={elementProps} />{/if}
