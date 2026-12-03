<script setup lang="ts">
/* The signed-in frame: sidebar, sticky header, skip link, navigation progress and the panels. */
import { computed, onMounted, onScopeDispose, ref, type CSSProperties } from "vue"

import { Button } from "@/components/keyframery/button"
import { Direction } from "@/components/keyframery/direction"
import { SidebarInset, SidebarProvider } from "@/components/keyframery/sidebar"
import { cn } from "@/lib/utils"

import type { Crumb } from "./router"
import { useRouter } from "./router"
import AppSidebar from "./shell/AppSidebar.vue"
import Header from "./shell/Header.vue"
import ShellPanels from "./shell/ShellPanels.vue"
import { provideShellState } from "./shell-state"
import { useStore } from "./store"

defineOptions({ inheritAttrs: false })
defineProps<{ crumbs: Crumb[] }>()

const { state, actions } = useStore()
const router = useRouter()
const shell = provideShellState()
const appearance = computed(() => state.appearance)
/* A rail by default between tablet and laptop widths; a column above. */
const collapsed = ref(false)
let stopFollowing: (() => void) | undefined
onMounted(() => {
  const query = window.matchMedia("(min-width: 768px) and (max-width: 1099px)")
  const follow = () => { collapsed.value = query.matches }
  follow()
  query.addEventListener("change", follow)
  stopFollowing = () => query.removeEventListener("change", follow)
})
onScopeDispose(() => stopFollowing?.())

/* Pages read the same spacing variables as the shell. */
const densityVars = computed<CSSProperties>(() => {
  const compact = appearance.value.density === "compact"
  return {
    "--br-page-x": compact ? "1rem" : "clamp(1rem, 3vw, 2rem)",
    "--br-page-top": compact ? "1rem" : "1.75rem",
    "--br-gap": compact ? "0.75rem" : "1rem",
    "--br-section": compact ? "1.25rem" : "1.75rem",
    "--br-row-tall": compact ? "3rem" : "3.5rem",
    "--sidebar-height": compact ? "1.75rem" : "2rem",
    "--sidebar-width": "16rem",
    "--sidebar-width-collapsed": "3.5rem",
    "--sidebar-width-mobile": "18rem",
    "--stat-padding": compact ? "1rem" : "1.25rem",
    "--stat-value-size": compact ? "24px" : "28px",
    "--card-padding": compact ? "1rem" : "1.25rem",
  }
})

const frameClass = cn(
  "group/shell min-h-svh w-full text-foreground",
  "bg-background data-[sidebar-style=inset]:not-data-mobile:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))] dark:data-[sidebar-style=inset]:not-data-mobile:bg-card",
)
const insetClass = cn(
  "flex min-h-svh flex-col",
  "group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:my-2 group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:me-2 group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:min-h-[calc(100svh-1rem)]",
  "group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-[14px] group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] dark:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
)
</script>

<template>
  <Direction :dir="appearance.dir" @dir-change="(dir: typeof appearance.dir) => actions.setAppearance({ dir })" class="min-h-svh">
    <SidebarProvider
      v-model:collapsed="collapsed"
      :mobile-breakpoint="768"
      :data-sidebar-style="appearance.sidebar"
      :data-density="appearance.density"
      :style="densityVars"
      :class="frameClass"
    >
      <Button
        size="sm"
        class="pointer-events-none fixed top-2 start-2 z-[60] opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
      >
        Skip to content
        <template #render="{ props, children }">
          <a v-bind="props" href="#content"><component :is="children" /></a>
        </template>
      </Button>
      <AppSidebar />
      <SidebarInset :class="insetClass">
        <template #render="{ props }">
          <div v-bind="props">
            <Header :crumbs="crumbs" />
            <main id="content" :tabindex="-1" class="mx-auto w-full max-w-[1280px] flex-1 px-[var(--br-page-x)] pt-[var(--br-page-top)] pb-16 outline-none">
              <template v-for="replay in [shell.replay]" :key="replay">
                <slot />
              </template>
            </main>
          </div>
        </template>
      </SidebarInset>
      <ShellPanels />
    </SidebarProvider>
  </Direction>
  <div
    v-if="router.visits"
    :key="router.visits"
    aria-hidden="true"
    class="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-[var(--chart-1)] opacity-0 animate-[br-progress_calc(620ms*var(--kf-speed,1))_var(--ease-house)_forwards] rtl:origin-right motion-reduce:hidden"
  />
</template>

<style>
@keyframes br-progress {
  0% { scale: 0 1; opacity: 1 }
  70% { scale: .92 1; opacity: 1 }
  100% { scale: 1 1; opacity: 0 }
}
</style>
