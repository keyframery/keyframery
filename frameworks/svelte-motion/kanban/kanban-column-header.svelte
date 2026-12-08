<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnHeaderProps = Omit<PartProps<SdkPartProps<"header", StateOf<typeof kanban, "column-header">>>, "value"> & PropsOf<typeof kanban, "column-header">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanColumnHeaderProps = $props()
  const part = usePart(kanban, "column-header", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["column-header"], className) })
</script>

{#if part.present}<Part tag="header" {part} props={elementProps} />{/if}
