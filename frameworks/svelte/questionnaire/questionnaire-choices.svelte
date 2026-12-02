<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireChoicesProps = Omit<PartProps<ComponentProps<typeof parts.Choices>>, "name"> & { groupClass?: string }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { RadioGroup } from "@ui-sdk/svelte/radio"
  import { CheckboxGroup } from "@ui-sdk/svelte/checkbox"
  import { choicesClass, groupClass, radioGlide, radioGroupMotion, useItemName, useQuestionnaire } from "./parts"
  let { groupClass: groupClassName, class: className, children: content, ...rest }: QuestionnaireChoicesProps = $props()
  const name = useItemName("QuestionnaireChoices")
  const { api } = useQuestionnaire()
</script>

<parts.Choices {...rest} class={cn(choicesClass, className)} name={name()}>
  {#snippet children(state)}
    {#if state.multiple}
      <CheckboxGroup name={state.name} aria-labelledby={state.labelledBy} aria-invalid={state.invalid || undefined}
        value={Array.isArray(state.value) ? state.value : []}
        onValueChange={(value, details) => api.answer(state.name, value, details.event)}
        class={cn(groupClass, groupClassName)}>{@render content?.(state)}</CheckboxGroup>
    {:else}
      <RadioGroup name={state.name} aria-labelledby={state.labelledBy} aria-invalid={state.invalid || undefined}
        value={typeof state.value === "string" ? state.value : null}
        onValueChange={(value, details) => api.answer(state.name, value ?? "", details.event)}
        class={cn(radioGroupMotion, radioGlide, groupClass, groupClassName)}>{@render content?.(state)}</RadioGroup>
    {/if}
  {/snippet}
</parts.Choices>
