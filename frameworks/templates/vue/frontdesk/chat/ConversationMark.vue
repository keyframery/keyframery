<script setup lang="ts">
import { Hash, LockKeyhole } from "@lucide/vue"
import { computed } from "vue"

import { cn } from "@/lib/utils"

import { isChannel } from "../chat-data"
import type { Conversation } from "../data"
import { useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ conversation: Conversation; large?: boolean }>()
const { state } = useStore()
const t = useT()
const other = computed(() => state.team.find((person) => person.id !== me(state)?.id && props.conversation.memberIds.includes(person.id)))
</script>

<template>
  <span v-if="isChannel(conversation)" :title="conversation.private ? t('Private channel') : undefined" :class="cn('grid shrink-0 place-items-center text-muted-foreground', large ? 'size-9 rounded-[10px] bg-accent text-foreground' : 'size-5')">
    <component :is="conversation.private ? LockKeyhole : Hash" v-bind="icon" />
  </span>
  <PersonAvatar v-else :person="other" :size="large ? 'md' : 'sm'" />
</template>
