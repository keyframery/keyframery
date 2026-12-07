<script setup lang="ts">
import { computed } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import type { Post } from "../data"
import { useT } from "../i18n"
import { toaster, useStore } from "../store"
import { fill } from "../team-strings"

const props = defineProps<{ post: Post; open: boolean }>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()
const { actions } = useStore()
const t = useT()
const live = computed(() => props.post.status === "published")
function unpublish() {
  try {
    actions.unpublishPost(props.post.id)
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not change this post."))
  }
}
</script>

<template>
  <AlertDialog :open="open" @open-change="(next: boolean) => emit('update:open', next)">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ fill(t(live ? "Unpublish {title}?" : "Cancel the schedule for {title}?"), { title: post.title }) }}</AlertDialogTitle>
        <AlertDialogDescription>{{ t(live ? "Readers can no longer open the post. It goes back to drafts with its text intact." : "The post stays a draft and won’t go out.") }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>{{ t("Keep it") }}</AlertDialogClose>
        <AlertDialogClose variant="destructive" :data-agent-confirm="live ? `Unpublishes “${post.title}”` : `Cancels the scheduled publish of “${post.title}”`" @click="unpublish">{{ t(live ? "Unpublish" : "Cancel schedule") }}</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
