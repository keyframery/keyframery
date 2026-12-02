<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type StepperListProps = PartProps<ComponentProps<typeof parts.List>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  import { listClass, listDescriptionClass, wordsClass } from "./classes"
  import StepperConnector from "./stepper-connector.svelte"
  import StepperDescription from "./stepper-description.svelte"
  import StepperIndicator from "./stepper-indicator.svelte"
  import StepperItem from "./stepper-item.svelte"
  import StepperStep from "./stepper-step.svelte"
  import StepperTitle from "./stepper-title.svelte"

  let { class: className, children: content, ...rest }: StepperListProps = $props()
</script>

<parts.List {...rest} class={cn(listClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#each state.steps as step (step.value)}
        <StepperItem value={step.value}>
          <StepperStep value={step.value}>
            <StepperIndicator value={step.value} />
            <span class={wordsClass}>
              <StepperTitle>{step.label}</StepperTitle>{" "}
              {#if step.description}
                <StepperDescription class={listDescriptionClass}>{step.description}</StepperDescription>
              {/if}
            </span>
          </StepperStep>
          <StepperConnector value={step.value} />
        </StepperItem>
      {/each}
    {/if}
  {/snippet}
</parts.List>
