<script setup lang="ts">
import { MessageSquare, Plus } from "@lucide/vue"
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"

import { canViewConversation } from "../chat-data"
import type { Conversation } from "../data"
import { ErrorPage } from "../errors"
import { useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { can, me, useStore } from "../store"
import ChatDirectory from "./ChatDirectory.vue"
import ConversationPanel from "./ConversationPanel.vue"
import NewDirectMessage from "./NewDirectMessage.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id?: string; kind?: "channel" | "dm" }>()
const { state } = useStore()
const t = useT()
const query = ref("")
const composing = ref(false)
const memberId = computed(() => me(state)?.id)
const writable = computed(() => can(state, "chat:write"))
const visible = (row: Conversation) => canViewConversation(row, memberId.value)
const channels = computed(() => state.channels.filter(visible))
const dms = computed(() => state.directMessages.filter(visible))
const active = computed(() => props.id ? (props.kind === "dm" ? dms.value : channels.value).find((row) => row.id === props.id) : channels.value[0])
</script>

<template>
  <ErrorPage v-if="id && !active" code="404" />
  <div v-else :class="pageStack">
    <header>
      <PageHeader :title="t('Chat')">
        <template v-if="writable && !id" #actions>
          <Button variant="primary" @click="composing = true"><Plus v-bind="icon" />{{ t("New direct message") }}</Button>
        </template>
      </PageHeader>
    </header>
    <div class="grid h-[calc(var(--fd-viewport-bottom,100dvh)-10rem-var(--fd-ask-dock))] min-h-[430px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl bg-card shadow-[0_0_0_1px_var(--border)] md:h-[calc(var(--fd-viewport-bottom,100dvh)-11rem-var(--fd-ask-dock))] md:min-h-[520px] md:grid-cols-[minmax(190px,24%)_minmax(0,1fr)]">
      <ChatDirectory v-model:query="query" :channels="channels" :dms="dms" :active="active" :explicit="!!id" />
      <ConversationPanel v-if="active" :key="active.id" :conversation="active" :explicit="!!id" />
      <Empty v-else class="max-md:hidden">
        <EmptyHeader>
          <EmptyMedia variant="icon"><MessageSquare v-bind="icon" /></EmptyMedia>
          <EmptyTitle>{{ t("Choose a conversation") }}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </div>
    <NewDirectMessage v-if="composing && writable" @close="composing = false" />
  </div>
</template>
