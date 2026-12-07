<script setup lang="ts">
import { CircleHelp } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"

import { matchesHelp } from "../help-topics"
import { translate, useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import ContactSupport from "./ContactSupport.vue"
import FaqAnswers from "./FaqAnswers.vue"
import HelpSearch from "./HelpSearch.vue"
import TopicButtons from "./TopicButtons.vue"

const { state } = useStore()
const t = useT()
const language = useLanguage()
const router = useRouter()
const query = computed(() => router.query.get("q") ?? "")
const topic = computed(() => router.query.get("topic"))
const opened = computed(() => router.query.get("question") ?? undefined)
const groups = computed(() => state.helpCategories
  .filter(({ id }) => !topic.value || topic.value === id)
  .map((category) => ({
    category,
    questions: state.faqs.filter((faq) => faq.categoryId === category.id &&
      matchesHelp(query.value, faq.question, faq.answer, category.name)),
  }))
  .filter(({ questions }) => questions.length))
</script>

<template>
  <div :class="pageStack">
    <PageHeader
      :title="t('Frequently asked questions')"
      :description="t('Answers about clinic setup, calendar connections and billing.')"
      :back="{ to: '/help-center', label: t('Back to help center') }"
    >
      <template #actions><ContactSupport /></template>
    </PageHeader>
    <div class="flex flex-col gap-3">
      <HelpSearch :label="t('Search questions')" :value="query" @change="(q) => router.setQuery({ q, question: null })" />
      <TopicButtons :topics="state.helpCategories" :selected="topic" />
    </div>
    <section v-for="{ category, questions } in groups" :key="category.id" class="grid max-w-4xl gap-2.5">
      <h2 class="text-[15px] font-semibold tracking-tight">{{ translate(language, category.name) }}</h2>
      <FaqAnswers :questions="questions" :initial-question="opened" />
    </section>
    <Empty v-if="!groups.length" class="min-h-52 rounded-xl border border-dashed border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><CircleHelp v-bind="icon" /></EmptyMedia>
        <EmptyTitle>{{ t("No matching questions") }}</EmptyTitle>
      </EmptyHeader>
      <Button @click="router.setQuery({ q: null, topic: null, question: null })">{{ t("Clear filters") }}</Button>
    </Empty>
  </div>
</template>
