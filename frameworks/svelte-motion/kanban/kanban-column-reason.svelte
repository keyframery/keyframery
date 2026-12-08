<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnReasonProps = Omit<PartProps<SdkPartProps<"div", StateOf<typeof kanban, "column-reason">>>, "value"> & PropsOf<typeof kanban, "column-reason">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import HeldReason from "./held-reason.svelte"

  let { value, class: className, children, ...rest }: KanbanColumnReasonProps = $props()
  const part = usePart(kanban, "column-reason", () => ({ value }))
  const elementProps = $derived({ ...rest, class: className, children: children ?? fallback })
</script>

{#snippet fallback(state: StateOf<typeof kanban, "column-reason">)}
  <HeldReason text={state.text} />
{/snippet}

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
