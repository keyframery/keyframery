<script module lang="ts">
  import type { Component, ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  type InputProps = PartProps<ComponentProps<typeof Input>>
  export type QuestionnaireInputProps = Omit<InputProps, "value" | "defaultValue" | "onValueChange" | "name"> & {
    inputClass?: InputProps["class"]
    control?: Component<InputProps>
  }
</script>

<script lang="ts">
  import { Input } from "$lib/components/keyframery/input"
  import { cn } from "$lib/utils"
  import { parts, useItemName, useQuestionnaire } from "./parts"

  let { class: className, inputClass, control: Control = Input, ...rest }: QuestionnaireInputProps = $props()
  const name = useItemName("QuestionnaireInput")
  const { api } = useQuestionnaire()
</script>

<parts.Input name={name()} class={cn("w-full min-w-0", className)}>
  {#snippet children(state)}
    <Control {...rest} class={cn("h-11", inputClass)} value={state.value} aria-invalid={state.invalid || undefined}
      onValueChange={(value, details) => api.answer(state.name, value, details.event, "input-change")} />
  {/snippet}
</parts.Input>
