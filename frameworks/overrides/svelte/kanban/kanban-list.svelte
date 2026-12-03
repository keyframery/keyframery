<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanListProps = Omit<PartProps<SdkPartProps<"ul", StateOf<typeof kanban, "list">>>, "value"> & PropsOf<typeof kanban, "list">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanListProps = $props()
  const part = usePart(kanban, "list", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["list"], className) })
</script>

{#if part.present}<Part tag="ul" {part} props={elementProps} />{/if}
