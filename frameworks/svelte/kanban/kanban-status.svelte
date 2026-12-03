<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanStatusProps = PartProps<SdkPartProps<"div", StateOf<typeof kanban, "status">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, children, ...rest }: KanbanStatusProps = $props()
  const part = usePart(kanban, "status")
  const elementProps = $derived({ ...rest, class: cn(partClasses["status"], className), children: children ?? fallback })
</script>

{#snippet fallback(state: StateOf<typeof kanban, "status">)}{state.text}{/snippet}

{#if part.present}<Part tag="div" {part} props={elementProps} />{/if}
