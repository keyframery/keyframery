<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanCardSelectProps = Omit<PartProps<SdkPartProps<"button", StateOf<typeof kanban, "card-select">>>, "value"> & PropsOf<typeof kanban, "card-select">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanCardSelectProps = $props()
  const part = usePart(kanban, "card-select", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["card-select"], className) })
</script>

{#if part.present}<Part tag="button" {part} props={elementProps} />{/if}
