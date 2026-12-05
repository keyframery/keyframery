<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanAddTriggerProps = Omit<PartProps<SdkPartProps<"button", StateOf<typeof kanban, "add-trigger">>>, "value"> & PropsOf<typeof kanban, "add-trigger">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { kind, value, placement, class: className, ...rest }: KanbanAddTriggerProps = $props()
  const part = usePart(kanban, "add-trigger", () => ({ kind, value, placement }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["add-trigger"], className) })
</script>

{#if part.present}<Part tag="button" {part} props={elementProps} />{/if}
