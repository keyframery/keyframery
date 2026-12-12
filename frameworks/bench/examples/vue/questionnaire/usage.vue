<script setup lang="ts">
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@/components/keyframery/questionnaire"

const items = [{ name: "service", required: true, choices: ["tune-up", "repair"] }]
</script>

<template>
  <Questionnaire aria-label="Book a service" :items="items" class="w-full max-w-[360px]" @submit.prevent>
    <QuestionnaireProgress />
    <QuestionnaireItems>
      <QuestionnaireItem name="service">
        <QuestionnaireTitle>What does the bike need?</QuestionnaireTitle>
        <QuestionnaireDescription>Choose the work to book.</QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="tune-up">Tune-up</QuestionnaireChoice>
          <QuestionnaireChoice value="repair">Puncture repair</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
    </QuestionnaireItems>
    <QuestionnaireActions>
      <QuestionnaireSubmit>Book it</QuestionnaireSubmit>
    </QuestionnaireActions>
  </Questionnaire>
</template>
