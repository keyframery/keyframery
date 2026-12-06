<script setup lang="ts">
import { ArrowLeft, ChevronRight, ThumbsDown, ThumbsUp } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card } from "@/components/keyframery/card"

import { date } from "../format"
import { helpPath } from "../help-topics"
import { translate, useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import ArticleBody from "./ArticleBody.vue"
import ArticleLink from "./ArticleLink.vue"
import ContactSupport from "./ContactSupport.vue"

const props = defineProps<{ id: string; publicPage?: boolean }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const article = computed(() => state.articles.find((row) => row.published && (row.id === props.id || row.slug === props.id)))
const back = computed(() => ({ to: helpPath(!!props.publicPage), label: t("Back to help center") }))
const category = computed(() => state.helpCategories.find((row) => row.id === article.value?.categoryId))
const related = computed(() => state.articles.filter((row) => row.published && row.categoryId === article.value?.categoryId && row.id !== article.value?.id))
const vote = computed(() => article.value ? state.articleVotes[article.value.id] : undefined)
</script>

<template>
  <PageHeader
    v-if="!article" :title="t('Page not found')"
    :description="t('This help article may have moved or been removed.')" :back="back"
  />
  <div v-else :class="[pageStack, 'mx-auto w-full max-w-5xl']">
    <nav v-if="publicPage" :aria-label="t('Breadcrumb')">
      <ol class="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
        <li><a v-bind="linkProps(router, back.to)" class="rounded-[4px] font-medium text-foreground outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">{{ t("Help center") }}</a></li>
        <li aria-hidden="true"><ChevronRight :size="14" :stroke-width="1.75" class="rtl:-scale-x-100" /></li>
        <li aria-current="page" :lang="language === 'en' ? undefined : 'en'" class="truncate">{{ article.title }}</li>
      </ol>
    </nav>
    <nav v-else :aria-label="t('Help center')">
      <Button variant="ghost" class="px-0 hover:bg-transparent">
        <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, back.to))"><component :is="children" /></a></template>
        <ArrowLeft v-bind="icon" class="rtl:-scale-x-100" />{{ back.label }}
      </Button>
    </nav>
    <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_16rem]">
      <article class="min-w-0 rounded-[16px] border border-border bg-card p-5 sm:p-8">
        <header class="border-b border-border pb-5">
          <p v-if="category" class="mb-2 text-[13px] font-medium text-muted-foreground">{{ translate(language, category.name) }}</p>
          <h1 data-page-heading tabindex="-1" lang="en" dir="auto" class="text-3xl font-semibold tracking-tight outline-none">{{ article.title }}</h1>
          <p lang="en" dir="auto" class="mt-3 text-[14px] leading-relaxed text-muted-foreground">{{ article.summary }}</p>
          <time :datetime="article.updatedAt" class="mt-3 block text-xs text-muted-foreground"><bdi>{{ date(article.updatedAt, language) }}</bdi></time>
        </header>
        <ArticleBody :body="article.body" />
        <footer class="mt-7 border-t border-border pt-5">
          <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="t('Was this article helpful?')">
            <p class="me-1 text-sm font-medium">{{ t("Was this article helpful?") }}</p>
            <div class="flex shrink-0 gap-2">
              <Button :aria-pressed="vote === true" :variant="vote === true ? 'primary' : 'default'" @click="actions.voteOnArticle(article!.id, true)">
                <ThumbsUp v-bind="icon" />{{ t("Yes") }}
              </Button>
              <Button :aria-pressed="vote === false" :variant="vote === false ? 'primary' : 'default'" @click="actions.voteOnArticle(article!.id, false)">
                <ThumbsDown v-bind="icon" />{{ t("No") }}
              </Button>
            </div>
          </div>
          <p role="status" class="mt-3 min-h-5 text-[13px] text-muted-foreground">{{ vote !== undefined ? t("Thanks for your feedback.") : "" }}</p>
        </footer>
      </article>
      <aside class="flex min-w-0 flex-col gap-3">
        <Card v-if="related.length" class="gap-3 p-4">
          <h2 class="text-sm font-semibold">{{ t("Related articles") }}</h2>
          <ul class="divide-y divide-border">
            <ArticleLink v-for="row in related" :key="row.id" :article="row" :public-page="!!publicPage" />
          </ul>
        </Card>
        <Card class="items-start gap-3 p-4">
          <h2 class="text-sm font-semibold">{{ t("Still need help?") }}</h2>
          <ContactSupport :public-page="publicPage" />
        </Card>
      </aside>
    </div>
  </div>
</template>
