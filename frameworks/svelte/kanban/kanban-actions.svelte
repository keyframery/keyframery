<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanActionsProps = Omit<PartProps<SdkPartProps<"div", StateOf<typeof kanban, "actions">>>, "value"> & PropsOf<typeof kanban, "actions">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"

  let { value, ...rest }: KanbanActionsProps = $props()
  const part = usePart(kanban, "actions", () => ({ value }))
  const elementProps = $derived(rest)
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
