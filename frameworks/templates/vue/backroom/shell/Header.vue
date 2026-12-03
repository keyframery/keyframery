<script setup lang="ts">
import { Monitor, Moon, Search, SlidersHorizontal, Sun } from "@lucide/vue"
import { computed, onMounted, onScopeDispose, ref } from "vue"

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/keyframery/breadcrumb"
import { Button } from "@/components/keyframery/button"
import { KbdCombo } from "@/components/keyframery/kbd"
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/keyframery/menu"
import { Separator } from "@/components/keyframery/separator"
import { SidebarTrigger } from "@/components/keyframery/sidebar"
import { cn } from "@/lib/utils"

import { HeaderAccount } from "../account"
import { icon } from "../kit"
import Notifications from "../Notifications.vue"
import { type Crumb, linkProps, useRouter } from "../router"
import { useShellState } from "../shell-state"
import { type Appearance, useStore } from "../store"

defineOptions({ inheritAttrs: false })
defineProps<{ crumbs: Crumb[] }>()

const { state, actions } = useStore()
const router = useRouter()
const { setOpen } = useShellState()
const scrolled = ref(false)
const onScroll = () => { scrolled.value = window.scrollY > 10 }
onMounted(() => {
  onScroll()
  window.addEventListener("scroll", onScroll, { passive: true })
})
onScopeDispose(() => {
  if (typeof window !== "undefined") window.removeEventListener("scroll", onScroll)
})
const glyphs = { light: Sun, dark: Moon, system: Monitor }
const theme = computed(() => state.appearance.theme)
const selectTheme = (value: Appearance["theme"]) => actions.setAppearance({ theme: value })
const headerClass = cn(
  "sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 px-[calc(var(--br-page-x)-0.375rem)]",
  "transition-[background-color,box-shadow,backdrop-filter] duration-[calc(200ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
  "group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-t-[14px]",
  "data-scrolled:bg-[color-mix(in_oklab,var(--background)_82%,transparent)] data-scrolled:shadow-[0_1px_0_var(--border)] data-scrolled:backdrop-blur-md",
)
</script>

<template>
  <header :data-scrolled="scrolled ? '' : undefined" :class="headerClass">
    <SidebarTrigger class="rtl:[&_svg]:-scale-x-100" />
    <Separator orientation="vertical" class="mx-1 h-4 self-center" />
    <Breadcrumb class="min-w-0 flex-1">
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
        aria-label="Search and commands"
        aria-keyshortcuts="Meta+K Control+K"
        class="hidden w-[13.5rem] justify-start gap-2 bg-muted/60 px-2.5 font-normal text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] hover:text-foreground md:inline-flex dark:bg-muted/50 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] lg:w-[15rem]"
        @click="setOpen('command', true)"
      >
        <Search v-bind="icon" />
        <span class="flex-1 text-start">Search…</span>
        <KbdCombo :keys="['mod', 'k']" />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Search and commands" class="md:hidden" @click="setOpen('command', true)">
        <Search v-bind="icon" />
      </Button>
      <Notifications />
      <Menu>
        <MenuTrigger :aria-label="`Theme: ${theme}`">
          <template #render="{ props }">
            <Button v-bind="props" variant="ghost" size="icon" class="hidden sm:inline-flex">
              <component :is="glyphs[theme]" v-bind="icon" />
            </Button>
          </template>
        </MenuTrigger>
        <MenuContent align="end" class="w-40">
          <MenuRadioGroup :value="theme" @value-change="selectTheme">
            <MenuRadioItem value="light" label="Light"><Sun v-bind="icon" class="text-muted-foreground" /> Light</MenuRadioItem>
            <MenuRadioItem value="dark" label="Dark"><Moon v-bind="icon" class="text-muted-foreground" /> Dark</MenuRadioItem>
            <MenuRadioItem value="system" label="System"><Monitor v-bind="icon" class="text-muted-foreground" /> System</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <Button variant="ghost" size="icon" aria-label="Appearance settings" class="hidden sm:inline-flex" @click="setOpen('appearance', true)">
        <SlidersHorizontal v-bind="icon" />
      </Button>
      <Separator orientation="vertical" class="mx-1.5 hidden h-4 self-center sm:block" />
      <HeaderAccount />
    </div>
  </header>
</template>
