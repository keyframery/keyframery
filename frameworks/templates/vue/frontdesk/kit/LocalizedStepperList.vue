<script setup lang="ts">
import {
  StepperConnector, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperStep, StepperTitle,
} from "@/components/keyframery/stepper"
import { checkPathClass, listDescriptionClass, numberClass, numberGoneClass, wordsClass } from "@/components/keyframery/stepper/parts"

import { count } from "../format"
import { useLanguage } from "../i18n"

const language = useLanguage()
</script>

<template>
  <StepperList v-if="language !== 'ar'" />
  <StepperList v-else v-slot="{ state }">
    <StepperItem v-for="step in state.steps" :key="step.value" :value="step.value">
      <StepperStep :value="step.value">
        <StepperIndicator v-slot="{ state: indicator }" :value="step.value">
          <span :class="[numberClass, (indicator.state === 'complete' || indicator.state === 'error') && numberGoneClass]">{{ count(indicator.index + 1, language) }}</span>
          <svg v-if="indicator.state === 'complete'" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-3.5">
            <path d="M3.5 8.5 6.5 11.5 12.5 4.75" :pathLength="1" :class="checkPathClass" />
          </svg>
          <svg v-else-if="indicator.state === 'error'" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-3.5">
            <path d="M8 4.5v4.25m0 3.25h.01" />
          </svg>
        </StepperIndicator>
        <span :class="wordsClass">
          <StepperTitle>{{ step.label }}</StepperTitle>
          <StepperDescription v-if="step.description" :class="listDescriptionClass">{{ step.description }}</StepperDescription>
        </span>
      </StepperStep>
      <StepperConnector :value="step.value" />
    </StepperItem>
  </StepperList>
</template>
