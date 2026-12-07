<script setup lang="ts">
import { ArrowRight } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { plans } from "../data"
import { count, moneyWhole } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"

const t = useT()
const language = useLanguage()
const router = useRouter()
const priceCopy = computed(() => t("{amount} per month").split("{amount}"))
</script>

<template>
  <section aria-labelledby="fd-landing-plans" class="flex flex-col gap-8">
    <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div class="max-w-[36rem]">
        <h2 id="fd-landing-plans" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{{ t("A plan for each stage of your practice") }}</h2>
        <p class="mt-3 text-[15px] leading-relaxed text-muted-foreground">{{ t("Every plan includes online booking, reminders and a shared calendar. Pay monthly, or yearly and save two months.") }}</p>
      </div>
      <Button>
        <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/front/pricing'))"><component :is="children" /></a></template>
        {{ t("Compare plans") }}<ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
      </Button>
    </div>
    <ul class="grid gap-3 md:grid-cols-3">
      <li v-for="plan in plans" :key="plan.id">
        <a
          v-bind="linkProps(router, `/front/checkout?plan=${plan.id}&interval=monthly`)"
          class="group flex h-full flex-col gap-4 rounded-[16px] border p-5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
          :class="plan.id === 'growth' ? 'border-foreground/25 bg-card' : 'border-border hover:border-foreground/20'"
        >
          <span class="flex items-center justify-between gap-3">
            <span class="text-[16px] font-semibold">{{ plan.name }}</span>
            <span class="text-[13px] text-muted-foreground">{{ t("{count} team seats").replace("{count}", count(plan.seats, language)) }}</span>
          </span>
          <span class="text-[13px] leading-relaxed text-muted-foreground">{{ translate(language, plan.description) }}</span>
          <span class="mt-auto flex items-end justify-between gap-3">
            <span class="flex items-baseline gap-1.5 text-muted-foreground">
              <span v-if="priceCopy[0]" class="text-[13px]">{{ priceCopy[0] }}</span>
              <bdi class="text-[26px] leading-none font-semibold tracking-tight text-foreground tabular-nums">{{ moneyWhole(plan.price, language) }}</bdi>
              <span v-if="priceCopy[1]" class="text-[13px]">{{ priceCopy[1].trim() }}</span>
            </span>
            <span class="inline-flex items-center gap-1 text-[13px] font-medium">
              {{ t("Choose {plan}").replace("{plan}", plan.name) }}
              <ArrowRight v-bind="icon" class="transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
            </span>
          </span>
        </a>
      </li>
    </ul>
  </section>
</template>
