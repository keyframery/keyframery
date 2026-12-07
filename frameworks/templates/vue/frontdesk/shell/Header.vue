<script setup lang="ts">
import { PanelTop, Search, SlidersHorizontal } from "@lucide/vue"
import { Button as ButtonPart } from "@ui-sdk/vue/button"
import { computed, ref, watch } from "vue"

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/keyframery/breadcrumb"
import { Button } from "@/components/keyframery/button"
import { KbdCombo } from "@/components/keyframery/kbd"
import { Separator } from "@/components/keyframery/separator"
import { SidebarTrigger, useSidebar } from "@/components/keyframery/sidebar"
import { cn } from "@/lib/utils"

import { useAsk } from "../ask"
import { HeaderAccount } from "../account"
import { useT } from "../i18n"
import { icon } from "../kit"
import { Notifications } from "../notifications"
import { type Crumb, linkProps, useRouter } from "../router"
import { useShellState } from "../shell-state"
import { useStore } from "../store"
import ThemeMenu from "./ThemeMenu.vue"
import TopNavigation from "./TopNavigation.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ crumbs: Crumb[] }>()

const { state } = useStore()
const router = useRouter()
const { setOpen } = useShellState()
const sidebar = useSidebar()
const t = useT()
const horizontal = computed(() => state.appearance.layout === "horizontal" && !sidebar.isMobile.value)
const ask = useAsk()
const header = ref<HTMLDivElement | null>(null)
const scrolled = ref(false)
watch([header, () => ask.enabled], ([el], _, onCleanup) => {
  if (!el) return
  const scroller = el.closest("[data-fd-scroll]")
  const target = scroller ?? window
  const onScroll = () => { scrolled.value = (scroller?.scrollTop ?? window.scrollY) > 10 }
  onScroll()
  target.addEventListener("scroll", onScroll, { passive: true })
  onCleanup(() => target.removeEventListener("scroll", onScroll))
}, { flush: "post" })
const headerClass = cn(
  "flex h-14 shrink-0 items-center gap-2 px-[calc(var(--fd-page-x)-0.375rem)]",
  "transition-[background-color,box-shadow,backdrop-filter] duration-[calc(200ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
  "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-t-[14px]",
  "data-scrolled:bg-[color-mix(in_oklab,var(--background)_82%,transparent)] data-scrolled:shadow-[0_1px_0_var(--border)] data-scrolled:backdrop-blur-md",
)
</script>

<template>
  <div ref="header" class="sticky top-0 z-20">
    <header :data-scrolled="scrolled ? '' : undefined" :class="headerClass">
      <Button v-if="horizontal" variant="ghost" size="icon" :aria-label="t('Toggle the sidebar')" :aria-expanded="!sidebar.collapsed.value" @click="sidebar.toggle()">
        <PanelTop v-bind="icon" />
      </Button>
      <SidebarTrigger v-else :aria-label="t('Toggle the sidebar')" class="rtl:[&_svg]:-scale-x-100">
          <template #render="{ props, children }">
            <ButtonPart v-bind="props"><component :is="children" /></ButtonPart>
          </template>
        </SidebarTrigger>
      <Separator orientation="vertical" class="mx-1 h-4 self-center" />
      <Breadcrumb :aria-label="t('Breadcrumb')" class="min-w-0 flex-1">
        <BreadcrumbList class="flex-nowrap">
          <BreadcrumbItem class="hidden min-w-0 sm:inline-flex">
            <BreadcrumbLink v-bind="linkProps(router, '/')" class="truncate">{{ state.settings.name }}</BreadcrumbLink>
          </BreadcrumbItem>
          <template v-for="(crumb, i) in crumbs" :key="`${crumb.label}-${i}`">
            <BreadcrumbSeparator :class="cn(i === crumbs.length - 1 ? 'hidden sm:inline-flex' : 'hidden md:inline-flex', 'rtl:[&_svg]:-scale-x-100')" />
            <BreadcrumbItem :class="cn('min-w-0', i < crumbs.length - 1 && 'hidden md:inline-flex')">
              <BreadcrumbPage v-if="i === crumbs.length - 1 || !crumb.to" class="truncate">{{ crumb.label }}</BreadcrumbPage>
              <BreadcrumbLink v-else v-bind="linkProps(router, crumb.to)" class="truncate">{{ crumb.label }}</BreadcrumbLink>
            </BreadcrumbItem>
          </template>
        </BreadcrumbList>
      </Breadcrumb>
      <div class="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          :aria-label="t('Search and commands')"
          aria-keyshortcuts="Meta+K Control+K"
          class="hidden w-[13.5rem] justify-start gap-2 bg-muted/60 px-2.5 font-normal text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] hover:text-foreground md:inline-flex dark:bg-muted/50 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] lg:w-[15rem]"
          @click="setOpen('command', true)"
        >
          <Search v-bind="icon" />
          <span class="flex-1 text-start">{{ t("Search…") }}</span>
          <KbdCombo :keys="['mod', 'k']" />
        </Button>
        <Button variant="ghost" size="icon" :aria-label="t('Search and commands')" class="md:hidden" @click="setOpen('command', true)">
          <Search v-bind="icon" />
        </Button>
        <Notifications />
        <ThemeMenu />
        <Button variant="ghost" size="icon" :aria-label="t('Appearance settings')" class="hidden sm:inline-flex" @click="setOpen('appearance', true)">
          <SlidersHorizontal v-bind="icon" />
        </Button>
        <Separator orientation="vertical" class="mx-1.5 hidden h-4 self-center sm:block" />
        <HeaderAccount />
      </div>
    </header>
    <TopNavigation v-if="horizontal && !sidebar.collapsed.value" />
  </div>
</template>
