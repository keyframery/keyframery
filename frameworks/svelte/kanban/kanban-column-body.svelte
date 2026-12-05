<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnBodyProps = Omit<PartProps<SdkPartProps<"div", StateOf<typeof kanban, "column-body">>>, "value"> & PropsOf<typeof kanban, "column-body">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanColumnBodyProps = $props()
  const part = usePart(kanban, "column-body", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["column-body"], className) })
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
