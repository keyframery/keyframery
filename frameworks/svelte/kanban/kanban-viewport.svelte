<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanViewportProps = PartProps<SdkPartProps<"div", StateOf<typeof kanban, "viewport">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: KanbanViewportProps = $props()
  const part = usePart(kanban, "viewport")
  const elementProps = $derived({ ...rest, class: cn(partClasses["viewport"], className) })
</script>

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
