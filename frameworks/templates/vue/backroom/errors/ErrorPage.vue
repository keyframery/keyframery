<script setup lang="ts">
import { ArrowLeft, LayoutGrid, LogIn, RotateCw } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"

import { errorCopy, type ErrorCode } from "./copy"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ code: ErrorCode; standalone?: boolean; onRetry?: () => void }>()
const router = useRouter()
const { state, actions } = useStore()
const signedIn = computed(() => !!me(state))
const content = computed(() => errorCopy[props.code])

function goBack() {
  if (router.visits > 0) router.back()
  else router.navigate("/")
}

function signIn() {
  if (router.exists("/sign-in")) router.navigate("/sign-in")
  else {
    actions.signIn(state.team[0].id)
    if (props.code === "401" && router.path === "/401") router.navigate("/")
  }
}

function retry() {
  if (props.onRetry) props.onRetry()
  else window.location.reload()
}
</script>

<template>
  <component
    :is="standalone ? 'main' : 'div'"
    :class="standalone ? 'relative grid min-h-svh place-items-center bg-background px-4 py-16 text-foreground' : 'grid min-h-[calc(100svh-10rem)] place-items-center px-4 py-16'"
  >
    <div v-if="standalone" class="absolute inset-x-0 top-0 flex h-14 items-center px-5 text-[14px] font-semibold tracking-tight">{{ state.settings.name }}</div>
    <section aria-labelledby="error-title" class="mx-auto flex max-w-[30rem] flex-col items-center text-center">
      <div aria-hidden="true" class="text-[clamp(88px,18vw,148px)] leading-none font-semibold tracking-[-0.06em] text-foreground/[0.09] tabular-nums select-none dark:text-foreground/[0.12]">{{ code }}</div>
      <h1 id="error-title" data-page-heading tabindex="-1" class="-mt-3 text-[22px] leading-tight font-semibold tracking-tight outline-none text-balance">{{ content.title }}</h1>
      <p class="mt-2.5 text-[14px] leading-relaxed text-pretty text-muted-foreground">{{ content.body }}</p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-2">
        <Button v-if="code === '401' && !signedIn" variant="primary" size="lg" @click="signIn">
          <LogIn v-bind="icon" /> Sign in again
        </Button>
        <Button v-else-if="code === '500' || code === '503'" variant="primary" size="lg" @click="retry">
          <RotateCw v-bind="icon" /> {{ code === '503' ? 'Check again' : 'Try again' }}
        </Button>
        <Button v-else size="lg" @click="goBack">
          <ArrowLeft v-bind="icon" class="rtl:-scale-x-100" /> Go back
        </Button>
        <Button v-if="signedIn || code !== '401'" size="lg" :variant="code === '500' || code === '503' ? 'default' : 'primary'">
          <template #render="{ props: button, children }">
            <a @click="linkProps(router, '/').onClick($event)" v-bind="button" :href="router.href('/')"><component :is="children" /></a>
          </template>
          <LayoutGrid v-bind="icon" /> Back to the dashboard
        </Button>
      </div>
      <p class="mt-10 text-[12px] text-muted-foreground tabular-nums">Error {{ code }} · {{ router.basePath }}{{ router.path === '/' ? '' : router.path }}</p>
    </section>
  </component>
</template>
