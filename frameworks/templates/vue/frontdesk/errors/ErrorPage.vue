<script setup lang="ts">
import { ArrowLeft, LayoutGrid, LogIn, RotateCw } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { errorCopy, type ErrorCode } from "../errors"
import { count } from "../format"
import { useT } from "../i18n"
import { icon, WorkspaceMark } from "../kit"
import { linkProps, useRouter } from "../router"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ code: ErrorCode; standalone?: boolean; onRetry?: () => void }>(), { standalone: false })
const router = useRouter()
const t = useT()
const { state } = useStore()
const signedIn = computed(() => !!me(state) && !state.session?.locked)
const copy = computed(() => errorCopy[props.code])
const displayCode = computed(() => count(Number(props.code), t.language))
const retryable = computed(() => props.code === "500" || props.code === "503")

const goBack = () => {
  /* Back only when there is somewhere to go back to inside the admin; otherwise home. */
  if (router.visits > 0) router.back()
  else router.navigate("/")
}
const retry = () => (props.onRetry ?? (() => window.location.reload()))()
</script>

<template>
  <component :is="standalone ? 'main' : 'div'" :class="standalone ? 'relative grid min-h-svh place-items-center bg-background px-4 py-16 text-foreground' : 'grid min-h-[calc(100svh-10rem)] place-items-center px-4 py-16'">
    <div v-if="standalone" class="absolute inset-x-0 top-0 flex h-14 items-center gap-2.5 px-5 text-[14px] font-semibold tracking-tight"><WorkspaceMark size="sm" />{{ state.settings.name }}</div>
    <section aria-labelledby="error-title" class="mx-auto flex max-w-[30rem] flex-col items-center text-center">
      <div aria-hidden="true" class="text-[clamp(88px,18vw,148px)] leading-none font-semibold tracking-[-0.06em] text-foreground/[0.09] tabular-nums select-none dark:text-foreground/[0.12]">
        {{ displayCode }}
      </div>
      <h1 id="error-title" data-page-heading tabindex="-1" class="-mt-3 text-[22px] leading-tight font-semibold tracking-tight outline-none text-balance">
        {{ t(copy.title) }}
      </h1>
      <p class="mt-2.5 text-[14px] leading-relaxed text-pretty text-muted-foreground">{{ t(copy.body) }}</p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-2">
        <Button v-if="code === '401'" variant="primary" size="lg">
          <template #render="{ props: part, children }">
            <a v-bind="mergeProps(part, linkProps(router, '/sign-in'))"><component :is="children" /></a>
          </template>
          <LogIn v-bind="icon" />
          {{ t("Sign in again") }}
        </Button>
        <Button v-else-if="retryable" variant="primary" size="lg" @click="retry">
          <RotateCw v-bind="icon" />
          {{ code === "503" ? t("Check again") : t("Try again") }}
        </Button>
        <Button v-else size="lg" @click="goBack">
          <ArrowLeft v-bind="icon" class="rtl:-scale-x-100" />
          {{ t("Go back") }}
        </Button>
        <Button v-if="signedIn || code !== '401'" size="lg" :variant="retryable ? 'default' : 'primary'">
          <template #render="{ props: part, children }">
            <a v-bind="mergeProps(part, linkProps(router, '/'))"><component :is="children" /></a>
          </template>
          <LayoutGrid v-bind="icon" />
          {{ t("Back to the dashboard") }}
        </Button>
      </div>
      <p class="mt-10 text-[12px] text-muted-foreground tabular-nums">{{ t("Error") }} {{ displayCode }} · <bdi class="break-all">{{ router.basePath }}{{ router.path === "/" ? "" : router.path }}</bdi></p>
    </section>
  </component>
</template>
