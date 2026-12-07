<script setup lang="ts">
import { ref, watch } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import { fill } from "../crm-strings"
import { useT } from "../i18n"

const props = defineProps<{ name: string | null; description: string }>()
const emit = defineEmits<{ close: []; confirm: [] }>()
const t = useT()
const shown = ref(props.name)
watch(() => props.name, (name) => { if (name !== null) shown.value = name })
</script>

<template>
  <AlertDialog :open="name !== null" @open-change="(open) => { if (!open) emit('close') }">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ fill(t("Delete {name}?"), { name: shown ?? "" }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ description }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Keep") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" :data-agent-confirm='`Deletes ${shown ?? ""}`' @click="emit('confirm')">
            {{ t("Delete") }}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
</template>
