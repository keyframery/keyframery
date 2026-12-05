<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanCardTitleProps = Omit<PartProps<SdkPartProps<"span", StateOf<typeof kanban, "card-title">>>, "value"> & PropsOf<typeof kanban, "card-title">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, children, ...rest }: KanbanCardTitleProps = $props()
  const part = usePart(kanban, "card-title", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["card-title"], className), children: children ?? fallback })
</script>

{#snippet fallback(state: StateOf<typeof kanban, "card-title">)}{state.text}{/snippet}

{#if part.present}<Part tag="span" {part} props={elementProps} />{/if}
