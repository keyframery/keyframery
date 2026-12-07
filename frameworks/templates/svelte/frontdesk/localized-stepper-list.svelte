<script lang="ts">
  /* The stepper's list with its step numbers in the reader's digits (Arabic-Indic in Arabic). */
  import {
    StepperConnector, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperStep, StepperTitle,
    type StepperListProps,
  } from "$lib/components/keyframery/stepper"
  import { checkPathClass, listDescriptionClass, numberClass, numberGoneClass, wordsClass } from "$lib/components/keyframery/stepper/classes"
  import { cn } from "$lib/utils"

  import { count } from "./format"
  import { useLanguage } from "./i18n"

  let props: StepperListProps = $props()
  const language = useLanguage()
</script>

{#if language() !== "ar" || props.children}
  <StepperList {...props} />
{:else}
  <StepperList {...props}>
    {#snippet children(state)}
      {#each state.steps as step (step.value)}
        <StepperItem value={step.value}>
          <StepperStep value={step.value}>
            <StepperIndicator value={step.value}>
              {#snippet children(indicator)}
                <span class={cn(numberClass, (indicator.state === "complete" || indicator.state === "error") && numberGoneClass)}>{count(indicator.index + 1, language())}</span>
                {#if indicator.state === "complete"}
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-3.5">
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.75" pathLength={1} class={checkPathClass} />
                  </svg>
                {:else if indicator.state === "error"}
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="size-3.5">
                    <path d="M8 4.5v4.25m0 3.25h.01" />
                  </svg>
                {/if}
              {/snippet}
            </StepperIndicator>
            <span class={wordsClass}>
              <StepperTitle>{step.label}</StepperTitle>{" "}
              {#if step.description}<StepperDescription class={listDescriptionClass}>{step.description}</StepperDescription>{/if}
            </span>
          </StepperStep>
          <StepperConnector value={step.value} />
        </StepperItem>
      {/each}
    {/snippet}
  </StepperList>
{/if}
