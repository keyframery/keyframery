<script setup lang="ts">
/* The signed-in frame. See shell.ts. */
import { computed, onBeforeUnmount, onMounted, onScopeDispose, ref, watch } from "vue"

import { SidebarInset, SidebarProvider } from "@/components/keyframery/sidebar"
import { cn } from "@/lib/utils"

import { useAsk } from "../ask"
import { askSafeBottom, useAskViewport } from "../ask-viewport"
import { useRouter, type Crumb } from "../router"
import { densityVars } from "../shell"
import { provideShellState } from "../shell-state"
import { useStore } from "../store"
import AppSidebar from "./AppSidebar.vue"
import Header from "./Header.vue"
import ProgressLine from "./ProgressLine.vue"
import ShellPanels from "./ShellPanels.vue"
import SkipLink from "./SkipLink.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ crumbs: Crumb[] }>()

const { state } = useStore()
const shell = provideShellState()
const ask = useAsk()
const viewport = useAskViewport()
const { pageScroller } = useRouter()
const dock = computed(() => ({
  "--fd-viewport-bottom": ask.enabled && viewport.value.height ? `${viewport.value.top + viewport.value.height}px` : "100dvh",
  "--fd-ask-dock": ask.enabled ? `calc(3.75rem + ${askSafeBottom})` : "0px",
}))
const scroller = ref<HTMLDivElement | null>(null)
watch([scroller, () => ask.enabled], ([el, enabled]) => {
  pageScroller.value = enabled ? el : null
}, { flush: "post" })
onBeforeUnmount(() => {
  if (pageScroller.value === scroller.value) pageScroller.value = null
})
const a = computed(() => state.appearance)
/* A rail by default between tablet and laptop widths; a column above. Nothing is remembered. */
const collapsed = ref(a.value.layout === "compact")
let query: MediaQueryList | undefined
const follow = () => {
  collapsed.value = a.value.layout === "compact" || (a.value.layout !== "horizontal" && !!query?.matches)
}
onMounted(() => {
  query = window.matchMedia("(min-width: 768px) and (max-width: 1099px)")
  follow()
  query.addEventListener("change", follow)
})
watch(() => a.value.layout, follow)
onScopeDispose(() => query?.removeEventListener("change", follow))

const frameClass = cn(
  "group/shell min-h-svh w-full text-foreground",
  /* Inset: the sidebar sits on the shell's tone and the page is a raised sheet. */
  "bg-background md:data-[sidebar-style=inset]:not-data-mobile:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))] md:dark:data-[sidebar-style=inset]:not-data-mobile:bg-card",
)
const insetClass = cn(
  "flex min-h-svh min-w-0 flex-col",
  "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:my-2 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:me-2 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:min-h-[calc(100svh-1rem)]",
  "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-[14px] md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] md:dark:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
)
</script>

<template>
  <SidebarProvider
    v-model:collapsed="collapsed"
    :mobile-breakpoint="768"
    :data-sidebar-style="a.layout === 'horizontal' ? 'plain' : a.sidebar"
    :data-layout="a.layout"
    :data-skin="a.skin"
    :data-cards="a.cards"
    :data-density="a.density"
    :style="{ ...densityVars(a), ...dock }"
    :class="frameClass"
  >
    <SkipLink />
    <AppSidebar />
    <SidebarInset :data-fd-scroll="ask.enabled ? '' : undefined" :class="cn(insetClass, ask.enabled && 'h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] min-h-0! overflow-y-auto overscroll-contain scroll-pt-16 scroll-pb-4 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock)-0.5rem)]')">
      <template #render="{ props }">
        <div v-bind="props" ref="scroller">
          <Header :crumbs="crumbs" />
          <div class="flex min-w-0 flex-1">
            <main id="content" :tabindex="-1" class="mx-auto w-full min-w-0 max-w-[var(--fd-content-width)] flex-1 px-[var(--fd-page-x)] pt-[var(--fd-page-top)] pb-5 outline-none">
              <!-- The page, mounted afresh when the motion style or speed changed, so its numbers count up and its
                   charts grow again in the new style. Page state that matters lives in the address or the store. -->
              <template v-for="replay in [shell.replay]" :key="replay">
                <slot />
              </template>
            </main>
          </div>
        </div>
      </template>
    </SidebarInset>
    <ShellPanels />
  </SidebarProvider>
  <ProgressLine />
</template>
