<script setup lang="ts">
import { computed, mergeProps, nextTick, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { cn } from "@/lib/utils"

import { useT, type Message } from "../i18n"
import { PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { sections } from "../settings"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ section: string }>()
const router = useRouter()
const { state } = useStore()
const t = useT()
const current = computed(() => sections.find((item) => item.id === props.section) ?? sections[0])
const visible = computed(() => sections.filter(({ id }) => router.canOpen(`/settings/${id}`)))
const nav = ref<HTMLElement | null>(null)
watch(() => current.value.id, async () => {
  await nextTick()
  const link = nav.value?.querySelector<HTMLAnchorElement>("[aria-current=page]")
  if (link?.offsetWidth) link.scrollIntoView({ block: "nearest", inline: "nearest" })
}, { immediate: true })
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Settings')" :description="t(current.description as Message)" />
    <nav ref="nav" :aria-label="t('Settings sections')" :class="cn('-mx-1 flex gap-1 overflow-x-auto px-1 pb-1', state.appearance.layout === 'vertical' && 'lg:hidden')">
      <Button
        v-for="item in visible"
        :key="item.id"
        variant="ghost"
        :aria-current="item === current ? 'page' : undefined"
        :class="cn('shrink-0', item === current && 'bg-accent text-accent-foreground')"
      >
        <template #render="{ props: button, children }">
          <a v-bind="mergeProps(button, linkProps(router, `/settings/${item.id}`))"><component :is="children" /></a>
        </template>
        {{ t(item.label as Message) }}
      </Button>
    </nav>
    <div class="flex min-w-0 flex-col gap-[var(--fd-gap,1rem)]">
      <component :is="current.Component" :key="current.id" />
    </div>
  </div>
</template>
