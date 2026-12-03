<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanEmptyProps = PartProps<SdkPartProps<"div", StateOf<typeof kanban, "empty">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: KanbanEmptyProps = $props()
  const part = usePart(kanban, "empty")
  const elementProps = $derived({ ...rest, class: cn(partClasses["empty"], className) })
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
