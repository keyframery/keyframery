<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { Snippet } from "svelte"
  import type { StateOf } from "@ui-sdk/core"
  import type { questionnaire } from "$lib/components/keyframery/core/questionnaire-core"

  export type QuestionnaireChoiceProps = Omit<PartProps<ComponentProps<typeof parts.Choice>>, "name"> & { control?: Snippet<[StateOf<typeof questionnaire, "choice">]> }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import QuestionnaireChoiceControl from "./questionnaire-choice-control.svelte"
  import QuestionnaireChoiceLabel from "./questionnaire-choice-label.svelte"
  import QuestionnaireChoiceShortcut from "./questionnaire-choice-shortcut.svelte"
  import { choiceClass, useItemName } from "./parts"
  let { value, control, class: className, children: content, ...rest }: QuestionnaireChoiceProps = $props()
  const name = useItemName("QuestionnaireChoice")
</script>

<parts.Choice {...rest} class={cn(choiceClass, className)} name={name()} {value}>
  {#snippet children(state)}
    {#if control}{@render control(state)}{:else}<QuestionnaireChoiceControl {value} type={state.type} disabled={state.disabled} />{/if}
    <QuestionnaireChoiceLabel>{@render content?.(state)}</QuestionnaireChoiceLabel>
    <QuestionnaireChoiceShortcut {value} />
  {/snippet}
</parts.Choice>
