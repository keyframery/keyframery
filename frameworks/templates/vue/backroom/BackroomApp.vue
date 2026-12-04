<script setup lang="ts">
import { computed, h, onMounted, watch } from "vue"
import { MotionStyle } from "@/components/keyframery/motion-style"
import { ToastRegion } from "@/components/keyframery/toast"
import { backroomMotion, useApplyAppearance } from "./appearance"
import { ErrorPage, PageErrorBoundary } from "./errors"
import { titleOf, useRouter } from "./router"
import { Shell } from "./shell"
import { me, useStore } from "./store"

defineOptions({ inheritAttrs: false })
const { state, toaster } = useStore()
const router = useRouter()
useApplyAppearance(() => state.appearance)

const ctx = computed(() => ({ params: router.match?.params ?? {}, query: router.query }))
const route = computed(() => router.match?.route)
const bare = computed(() => route.value?.layout === "bare")
const signedOut = computed(() => (route.value ? (route.value.auth ?? !bare.value) : true) && !me(state))
const title = computed(() => signedOut.value ? "Signed out" : route.value ? titleOf(route.value, ctx.value) : "Page not found")
const crumbs = computed(() => route.value?.crumbs?.(ctx.value) ?? [{ label: title.value }])
const page = computed(() => route.value?.render(ctx.value) ?? h(ErrorPage, { code: "404" }))

onMounted(() => {
  watch(() => `${title.value} · ${state.settings.name}`, (next, _, onCleanup) => {
    const before = document.title
    document.title = next
    onCleanup(() => { document.title = before })
  }, { immediate: true })
})
watch([() => router.path, () => router.visits], () => {
  if (!router.visits) return
  const marked = document.querySelector<HTMLElement>("[data-page-autofocus]")
  const field = marked?.matches("input, textarea") ? marked : marked?.querySelector<HTMLElement>("input, textarea")
  const target = field ?? document.querySelector<HTMLElement>("[data-page-heading]")
  target?.focus({ preventScroll: true })
}, { flush: "post" })
</script>

<template>
  <div data-backroom class="min-h-svh bg-background [font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif)] text-foreground antialiased">
    <MotionStyle :preference="backroomMotion" />
    <ErrorPage v-if="signedOut" code="401" standalone />
    <component :is="page" v-else-if="bare" />
    <Shell v-else :crumbs="crumbs">
      <PageErrorBoundary :reset-key="router.path">
        <component :is="page" />
      </PageErrorBoundary>
    </Shell>
    <ToastRegion :toaster="toaster" />
  </div>
</template>
