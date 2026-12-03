<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanCardProps = Omit<PartProps<SdkPartProps<"li", StateOf<typeof kanban, "card">>>, "value"> & PropsOf<typeof kanban, "card">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanCardProps = $props()
  const part = usePart(kanban, "card", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["card"], className) })
</script>

{#if part.present}<Part tag="li" {part} props={elementProps} />{/if}
