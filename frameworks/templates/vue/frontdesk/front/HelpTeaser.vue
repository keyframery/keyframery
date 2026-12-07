<script setup lang="ts">
import { ArrowRight, ArrowUpRight } from "@lucide/vue"
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { articles } from "../data"
import { useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"

const t = useT()
const router = useRouter()
const popularArticles = ["create-a-booking-link", "connect-a-calendar", "update-reminders"]
const picks = popularArticles.map((slug) => articles.find((article) => article.slug === slug)).filter((article) => !!article)
</script>

<template>
  <section aria-labelledby="fd-landing-help" class="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
    <div>
      <h2 id="fd-landing-help" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{{ t("Set up in an afternoon") }}</h2>
      <p class="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-muted-foreground">{{ t("Step-by-step guides walk your team through booking links, calendar sync and reminders.") }}</p>
      <Button class="mt-6">
        <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/front/help-center'))"><component :is="children" /></a></template>
        {{ t("Visit the help center") }}<ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
      </Button>
    </div>
    <ul class="flex flex-col border-t border-border">
      <li v-for="article in picks" :key="article.id" class="border-b border-border">
        <a v-bind="linkProps(router, `/front/help-center/${article.slug}`)" lang="en" class="group flex items-start justify-between gap-6 rounded-[6px] py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span class="min-w-0">
            <span class="block text-[16px] font-semibold tracking-tight group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4">{{ article.title }}</span>
            <span class="mt-1 block text-[14px] leading-relaxed text-muted-foreground">{{ article.summary }}</span>
          </span>
          <ArrowUpRight v-bind="icon" class="mt-1 shrink-0 text-muted-foreground rtl:-scale-x-100" />
        </a>
      </li>
    </ul>
  </section>
</template>
