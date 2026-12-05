<script module lang="ts">
  import type { PropsOf, StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanDropIndicatorProps = Omit<PartProps<SdkPartProps<"div", StateOf<typeof kanban, "drop-indicator">>>, "value"> & PropsOf<typeof kanban, "drop-indicator">
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { value, class: className, ...rest }: KanbanDropIndicatorProps = $props()
  const part = usePart(kanban, "drop-indicator", () => ({ value }))
  const elementProps = $derived({ ...rest, class: cn(partClasses["drop-indicator"], className) })
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
