<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnTitleProps = Omit<PartProps<SdkPartProps<"h3", StateOf<typeof kanban, "column-title">>>, "value"> & PropsOf<typeof kanban, "column-title">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, children, ...rest }: KanbanColumnTitleProps = $props()
  const part = usePart(kanban, "column-title", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["column-title"], className), children: children ?? fallback })
</script>

{#snippet fallback(state: StateOf<typeof kanban, "column-title">)}{state.text}{/snippet}

{#if part.present}<Part tag="h3" {part} props={elementProps} />{/if}
