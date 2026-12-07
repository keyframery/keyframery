<script setup lang="ts">
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { fill } from "../format"
import { useLanguage, useT } from "../i18n"
import { WorkspaceMark } from "../kit"
import { linkProps, useRouter } from "../router"
import FrontLink from "./FrontLink.vue"

const frontNav = [
  { label: "Features", to: "/front", hash: "features" },
  { label: "Pricing", to: "/front/pricing" },
  { label: "Help center", to: "/front/help-center" },
] as const

const footerGroups = [
  { label: "Product", links: [
    { label: "Features", to: "/front", hash: "features" },
    { label: "Pricing", to: "/front/pricing" },
    { label: "Open the demo workspace", to: "/" },
  ] },
  { label: "Resources", links: [
    { label: "Help center", to: "/front/help-center" },
    { label: "Set up your first clinic", to: "/front/help-center/set-up-your-clinic", lang: "en" },
    { label: "Connect an external calendar", to: "/front/help-center/connect-a-calendar", lang: "en" },
  ] },
  { label: "Account", links: [
    { label: "Sign in", to: "/sign-in" },
    { label: "Create an account", to: "/sign-up" },
    { label: "Terms", to: "/terms" },
  ] },
] as const

const languageLinks = [
  ["en", "English"],
  ["es", "Español"],
  ["ar", "العربية"],
] as const

const width = "mx-auto w-full max-w-[74rem] px-5 sm:px-8"
const textLink = "rounded-[4px] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
const router = useRouter()
const t = useT()
const language = useLanguage()
const active = (to: string) => to !== "/front" && (router.path === to || router.path.startsWith(`${to}/`))
const languageTarget = (locale: string) => {
  const query = new URLSearchParams(router.query)
  query.set("lang", locale)
  return `${router.path}?${query}`
}
</script>

<template>
  <div data-frontdesk-public="" class="flex min-h-svh flex-col [--fd-section:1.75rem]">
    <div class="sr-only focus-within:not-sr-only focus-within:absolute focus-within:start-4 focus-within:top-4 focus-within:z-50">
      <Button variant="primary">
        <template #render="{ props, children }"><a v-bind="props" href="#fd-front-main"><component :is="children" /></a></template>
        {{ t("Skip to content") }}
      </Button>
    </div>
    <header class="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div :class="[width, 'flex h-14 items-center gap-4 sm:h-16 sm:gap-8']">
        <a v-bind="linkProps(router, '/front')" class="-ms-1 flex shrink-0 items-center gap-2.5 rounded-[10px] px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <WorkspaceMark />
          <span class="text-[16px] font-semibold tracking-tight">Larkspur</span>
        </a>
        <nav :aria-label="t('Public site navigation')" class="hidden items-center gap-1 md:flex">
          <FrontLink
            v-for="item in frontNav" :key="item.label" :to="item.to" :hash="'hash' in item ? item.hash : undefined" :aria-current="active(item.to) ? 'page' : undefined"
            class="rounded-[8px] px-3 py-1.5 text-[14px] font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground"
          >{{ t(item.label) }}</FrontLink>
        </nav>
        <div class="ms-auto flex items-center gap-1.5 sm:gap-2">
          <Button variant="ghost" class="bg-none! shadow-none!">
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/sign-in'))"><component :is="children" /></a></template>
            {{ t("Sign in") }}
          </Button>
          <Button variant="primary">
            <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/sign-up'))"><component :is="children" /></a></template>
            {{ t("Get started") }}
          </Button>
        </div>
      </div>
      <nav :aria-label="t('Public site sections')" :class="[width, '-mt-1 flex gap-1 overflow-x-auto pb-2 md:hidden']">
        <FrontLink
          v-for="item in frontNav" :key="item.label" :to="item.to" :hash="'hash' in item ? item.hash : undefined" :aria-current="active(item.to) ? 'page' : undefined"
          class="shrink-0 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground outline-none first:-ms-2.5 focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
        >{{ t(item.label) }}</FrontLink>
      </nav>
    </header>
    <main id="fd-front-main" tabindex="-1" :class="[width, 'flex-1 pt-10 pb-20 outline-none sm:pt-16 sm:pb-28']">
      <slot />
    </main>
    <footer class="border-t border-border bg-muted/30">
      <div :class="[width, 'grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-[1.4fr_repeat(3,1fr)]']">
        <div class="col-span-2 flex flex-col items-start gap-3 sm:col-span-3 lg:col-span-1">
          <a v-bind="linkProps(router, '/front')" class="-ms-1 flex items-center gap-2.5 rounded-[10px] px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <WorkspaceMark size="sm" />
            <span class="text-[15px] font-semibold tracking-tight">Larkspur</span>
          </a>
          <p class="max-w-[18rem] text-[13px] leading-relaxed text-muted-foreground">{{ t("Scheduling software for clinic front desks and the care networks they belong to.") }}</p>
        </div>
        <nav v-for="group in footerGroups" :key="group.label" :aria-label="t(group.label)" class="flex flex-col gap-3">
          <h2 class="text-[13px] font-semibold">{{ t(group.label) }}</h2>
          <ul class="flex flex-col gap-2.5 text-[13px] text-muted-foreground">
            <li v-for="link in group.links" :key="link.label">
              <FrontLink
                :to="link.to" :hash="'hash' in link ? link.hash : undefined"
                :lang="'lang' in link && language !== 'en' ? link.lang : undefined" :class="textLink"
              >{{ "lang" in link ? link.label : t(link.label) }}</FrontLink>
            </li>
          </ul>
        </nav>
      </div>
      <div :class="width">
        <div class="flex flex-col-reverse gap-4 border-t border-border py-6 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-[13px] text-muted-foreground"><bdi dir="ltr">{{ fill(t("© 2026 {company}"), { company: "Larkspur" }) }}</bdi> · {{ t("A sample company for the Frontdesk template.") }}</p>
          <nav :aria-label="t('Choose a language')" class="-ms-2 flex flex-wrap gap-1">
            <a
              v-for="[locale, name] in languageLinks" :key="locale" v-bind="linkProps(router, languageTarget(locale))"
              :hreflang="locale" :lang="locale" :aria-current="language === locale ? 'true' : undefined"
              class="rounded-[8px] px-2 py-1 text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-muted aria-[current=true]:font-medium aria-[current=true]:text-foreground"
            >{{ name }}</a>
          </nav>
        </div>
      </div>
    </footer>
  </div>
</template>
