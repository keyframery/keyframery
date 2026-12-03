<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnProps = Omit<PartProps<SdkPartProps<"section", StateOf<typeof kanban, "column">>>, "value"> & PropsOf<typeof kanban, "column">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanColumnProps = $props()
  const part = usePart(kanban, "column", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["column"], className) })
</script>

{#if part.present}<Part tag="section" {part} props={elementProps} />{/if}
