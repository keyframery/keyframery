<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanColumnCountProps = Omit<PartProps<SdkPartProps<"span", StateOf<typeof kanban, "column-count">>>, "value"> & PropsOf<typeof kanban, "column-count">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { Roll } from "$lib/components/keyframery/badge"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, children, ...rest }: KanbanColumnCountProps = $props()
  const part = usePart(kanban, "column-count", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["column-count"], className), children: children ?? fallback })
</script>

{#snippet fallback(state: StateOf<typeof kanban, "column-count">)}
  <span class="sr-only">{state.text}</span><Roll text={state.text} class="[mask-image:none]" />
{/snippet}

{#if part.present}<Part tag="span" {part} props={elementProps} />{/if}
