<script setup lang="ts">
/** Confirms a removal in the app and gives the agent bridge the same confirmation text. */
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import { useT } from "../i18n"
import type { Removal } from "../settings-kit"

defineOptions({ inheritAttrs: false })
defineProps<{ removal: Removal | null }>()
const emit = defineEmits<{ close: [] }>()
const t = useT()
</script>

<template>
  <AlertDialog :open="!!removal" @open-change="(open: boolean) => !open && emit('close')">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ removal?.title }}</AlertDialogTitle>
        <AlertDialogDescription>{{ removal?.description }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
        <AlertDialogClose variant="destructive" :data-agent-confirm="removal?.confirm" @click="removal?.run()">{{ removal?.label }}</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
