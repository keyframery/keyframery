<script setup lang="ts">
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import type { ChatMessage, Conversation } from "../data"
import { useT } from "../i18n"
import { useRouter } from "../router"
import ChatMessages from "./ChatMessages.vue"
import MessageComposer from "./MessageComposer.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ conversation: Conversation; root: ChatMessage; label: string; target: string | null; canPost: boolean }>()
const router = useRouter()
const t = useT()
</script>

<template>
  <Dialog open @open-change="(open) => { if (!open) router.setQuery({ thread: null, message: null }) }">
    <DialogBackdrop />
    <DialogContent class="flex h-[min(580px,calc(100dvh-32px))] flex-col overflow-hidden [--dialog-padding:0px] [--dialog-width:560px]">
      <DialogHeader class="border-b border-border px-4 py-3 pe-12">
        <DialogTitle>{{ t("Thread") }}</DialogTitle>
        <DialogDescription><bdi>{{ label }}</bdi></DialogDescription>
      </DialogHeader>
      <DialogClose variant="icon" :aria-label="t('Close')" class="rtl:right-auto rtl:left-3.5" />
      <ChatMessages :conversation="conversation" :root="root" :target="target" :can-post="canPost" />
      <MessageComposer v-if="canPost" :conversation="conversation" :label="label" :reply-to-id="root.id" />
    </DialogContent>
  </Dialog>
</template>
