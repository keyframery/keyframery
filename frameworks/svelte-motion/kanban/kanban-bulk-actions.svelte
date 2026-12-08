<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanBulkActionsProps = PartProps<SdkPartProps<"div", StateOf<typeof kanban, "bulk-actions">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: KanbanBulkActionsProps = $props()
  const part = usePart(kanban, "bulk-actions")
  const elementProps = $derived({ ...rest, class: cn(partClasses["bulk-actions"], className) })
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
