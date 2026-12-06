<script setup lang="ts">
import { BellOff } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/keyframery/item"

import { ago } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { KIND_ICON } from "../notifications"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const list = computed(() => state.notifications.filter((n) => !n.to || router.canOpen(n.to)).sort((a, b) => b.at.localeCompare(a.at)))
const ids = computed(() => list.value.filter((n) => !n.read).map((n) => n.id))
</script>

<template>
  <section :class="pageStack">
    <PageHeader :title="t('Notifications')" :description="t('Updates from your workspace.')">
      <template #actions>
        <Button :disabled="!ids.length" @click="actions.markNotificationsRead(ids)">{{ t("Mark all read") }}</Button>
      </template>
    </PageHeader>
    <div class="divide-y divide-border overflow-hidden rounded-[14px] border border-border">
      <template v-for="n in list" :key="n.id">
        <Item :id="n.id" class="rounded-none px-4 hover:bg-muted/50">
          <template v-if="n.to" #render="{ props, children }">
            <a v-bind="mergeProps(props, linkProps(router, n.to, () => actions.markNotificationsRead([n.id])))"><component :is="children" /></a>
          </template>
          <ItemMedia variant="icon"><component :is="KIND_ICON[n.kind]" v-bind="icon" /></ItemMedia>
          <ItemContent class="min-w-0">
            <ItemTitle class="text-[13px]">{{ n.title }}</ItemTitle>
            <ItemDescription class="text-[12px]">{{ n.body }}</ItemDescription>
          </ItemContent>
          <span class="text-xs text-muted-foreground">{{ ago(n.at, language) }}</span>
          <span v-if="!n.read" role="img" :aria-label="t('Unread')" class="size-2 shrink-0 rounded-full bg-[var(--chart-1)]" />
        </Item>
      </template>
      <Empty v-if="!list.length" class="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BellOff v-bind="icon" /></EmptyMedia>
          <EmptyTitle>{{ t("You're all caught up") }}</EmptyTitle>
          <EmptyDescription>{{ t("Deal updates, tickets and team activity appear here.") }}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  </section>
</template>
