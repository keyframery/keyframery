<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type KanbanInstructionsProps = PartProps<SdkPartProps<"p", StateOf<typeof kanban, "instructions">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { kanban } from "$lib/components/keyframery/core/kanban-core"
  import { partClasses } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, children, ...rest }: KanbanInstructionsProps = $props()
  const part = usePart(kanban, "instructions")
  const elementProps = $derived({ ...rest, class: cn(partClasses["instructions"], className), children: children ?? fallback })
</script>

{#snippet fallback(state: StateOf<typeof kanban, "instructions">)}{state.text}{/snippet}

{#if part.present}<Part tag="p" {part} props={elementProps} />{/if}
