<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnHandleProps = Omit<PartProps<SdkPartProps<"button", StateOf<typeof kanban, "column-handle">>>, "value"> & PropsOf<typeof kanban, "column-handle">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanColumnHandleProps = $props()
  const part = usePart(kanban, "column-handle", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["column-handle"], className) })
</script>

{#if part.present}<Part tag="button" {part} props={elementProps} />{/if}
