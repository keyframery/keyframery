<script setup lang="ts">
import { BookOpen, CalendarDays, CircleHelp, CreditCard, FileText, MessageCircle } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card } from "@/components/keyframery/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { cn } from "@/lib/utils"

import { matchesHelp } from "../help-topics"
import { translate, useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import ArticleLink from "./ArticleLink.vue"
import ContactSupport from "./ContactSupport.vue"
import FaqAnswers from "./FaqAnswers.vue"
import HelpSearch from "./HelpSearch.vue"
import TopicButtons from "./TopicButtons.vue"

defineProps<{ publicPage?: boolean }>()
const topicIcons = { "getting-started": BookOpen, scheduling: CalendarDays, "account-billing": CreditCard }
const { state } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const query = computed(() => router.query.get("q") ?? "")
const topic = computed(() => router.query.get("topic"))
const groups = computed(() => state.helpCategories
  .filter(({ id }) => !topic.value || topic.value === id)
  .map((category) => ({
    category,
    icon: topicIcons[category.id as keyof typeof topicIcons] ?? BookOpen,
    articles: state.articles.filter((article) => article.published && article.categoryId === category.id
      && matchesHelp(query.value, article.title, article.summary, category.name, article.body)),
  }))
  .filter(({ articles }) => articles.length))
</script>

<template>
  <div :class="cn(pageStack, publicPage && 'gap-10 sm:gap-12')">
    <div :class="cn('flex flex-col gap-5 rounded-[18px] border border-border bg-muted/35 px-5 py-6 sm:p-8', publicPage && 'sm:p-10')">
      <div v-if="publicPage">
        <h1 data-page-heading tabindex="-1" class="text-4xl font-semibold tracking-tight outline-none sm:text-5xl">{{ t("Help center") }}</h1>
        <p class="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">{{ t("Set up your clinic, connect your calendars and manage your Larkspur account.") }}</p>
      </div>
      <PageHeader v-else :title="t('Help center')" :description="t('Guides for setting up and running your clinic workspace.')">
        <template #actions>
          <Button>
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/faq'))"><component :is="children" /></a></template>
            <CircleHelp v-bind="icon" />{{ t("FAQ") }}
          </Button>
        </template>
      </PageHeader>
      <HelpSearch :label="t('Search articles')" :value="query" @change="(q) => router.setQuery({ q })" />
    </div>
    <section aria-labelledby="fd-help-topics" class="flex flex-col gap-4">
      <h2 id="fd-help-topics" class="text-lg font-semibold tracking-tight sm:text-xl">{{ t("Browse by topic") }}</h2>
      <TopicButtons :topics="state.helpCategories" :selected="topic" />
      <div v-if="groups.length" :class="['grid gap-3', groups.length === 1 ? 'sm:grid-cols-1 xl:grid-cols-1' : 'sm:grid-cols-2 xl:grid-cols-3']">
        <Card v-for="{ category, articles, icon: TopicIcon } in groups" :key="category.id" class="gap-4 p-4 sm:p-5">
          <div class="flex items-center gap-2.5">
            <span class="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-muted"><component :is="TopicIcon" v-bind="icon" /></span>
            <h3 class="text-[15px] font-semibold tracking-tight">{{ translate(language, category.name) }}</h3>
          </div>
          <p class="text-[13px] leading-relaxed text-muted-foreground">{{ translate(language, category.description) }}</p>
          <ul class="divide-y divide-border border-t border-border">
            <ArticleLink v-for="article in articles" :key="article.id" :article="article" :public-page="!!publicPage" :show-summary="groups.length === 1" />
          </ul>
        </Card>
      </div>
      <Empty v-else class="min-h-52 rounded-xl border border-dashed border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText v-bind="icon" /></EmptyMedia>
          <EmptyTitle>{{ t("No matching articles") }}</EmptyTitle>
        </EmptyHeader>
        <Button @click="router.setQuery({ q: null, topic: null })">{{ t("Clear filters") }}</Button>
      </Empty>
    </section>
    <section v-if="publicPage" class="flex flex-col gap-3" aria-labelledby="fd-help-questions">
      <h2 id="fd-help-questions" class="text-xl font-semibold tracking-tight">{{ t("Frequently asked questions") }}</h2>
      <FaqAnswers :questions="state.faqs" />
    </section>
    <section aria-labelledby="fd-help-contact" class="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/30 p-4 sm:p-5">
      <div class="flex items-center gap-3">
        <span class="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-background"><MessageCircle v-bind="icon" /></span>
        <div>
          <h2 id="fd-help-contact" class="text-sm font-semibold">{{ t("Still need help?") }}</h2>
          <p class="mt-1 text-[13px] text-muted-foreground">{{ t("Tell us what you are trying to do and where you got stuck.") }}</p>
        </div>
      </div>
      <ContactSupport :public-page="publicPage" />
    </section>
  </div>
</template>
