<script setup lang="ts">
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import type { Candidate } from "../data"
import { useT } from "../i18n"
import { fill } from "../team-strings"

defineProps<{ candidate: Candidate }>()
const emit = defineEmits<{ close: []; reject: [id: string] }>()
const t = useT()
</script>

<template>
  <AlertDialog :open="true" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ fill(t("Reject {name}?"), { name: candidate.name }) }}</AlertDialogTitle>
        <AlertDialogDescription>{{ t("The candidate leaves the active pipeline. Their application and notes stay on file, and you can move them back later.") }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
        <AlertDialogClose variant="destructive" :data-agent-confirm="`Rejects ${candidate.name}'s application`" @click="emit('reject', candidate.id)">{{ t("Reject candidate") }}</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
