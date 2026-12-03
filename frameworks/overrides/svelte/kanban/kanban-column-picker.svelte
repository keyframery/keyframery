<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnPickerProps = PartProps<SdkPartProps<"div", StateOf<typeof kanban, "column-picker">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: KanbanColumnPickerProps = $props()
  const part = usePart(kanban, "column-picker")
  const elementProps = $derived({ ...rest, class: cn(partClasses["column-picker"], className) })
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
