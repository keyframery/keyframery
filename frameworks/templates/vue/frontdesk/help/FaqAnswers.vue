<script setup lang="ts">
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/keyframery/accordion"
import { Card } from "@/components/keyframery/card"

import type { Faq } from "../data"
import { useLanguage } from "../i18n"

defineProps<{ questions: Faq[]; initialQuestion?: string }>()
const language = useLanguage()
</script>

<template>
  <Card :lang="language === 'en' ? undefined : 'en'" class="block px-4 py-1 sm:px-6">
    <Accordion :key="initialQuestion" :default-value="initialQuestion ? [initialQuestion] : undefined" collapsible multiple keep-mounted>
      <AccordionItem v-for="item in questions" :key="item.id" :value="item.id">
        <AccordionHeader>
          <template #render="{ props, children }"><h3 v-bind="props"><component :is="children" /></h3></template>
          <AccordionTrigger class="text-start">{{ item.question }}</AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel class="max-w-[72ch] *:pe-10 *:ps-0">{{ item.answer }}</AccordionPanel>
      </AccordionItem>
    </Accordion>
  </Card>
</template>
