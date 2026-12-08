<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireChoiceShortcutProps = Omit<PartProps<ComponentProps<typeof parts.ChoiceShortcut>>, "name">
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { useItemName } from "./parts"
  let { class: className, children: content, ...rest }: QuestionnaireChoiceShortcutProps = $props()
  const name = useItemName("QuestionnaireChoiceShortcut")
</script>

<parts.ChoiceShortcut {...rest} class={cn(className)} name={name()}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}{state.shortcut}{/if}
  {/snippet}
</parts.ChoiceShortcut>
