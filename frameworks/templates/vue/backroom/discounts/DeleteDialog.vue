<script setup lang="ts">
import { computed, ref, watch } from "vue"

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/keyframery/alert-dialog"
import { Input } from "@/components/keyframery/input"

import { LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ ids: string[] | null }>()
const emit = defineEmits<{ close: [done: boolean] }>()
const { state, actions } = useStore()
const typed = ref("")
watch(() => props.ids, () => { typed.value = "" })
const many = computed(() => (props.ids?.length ?? 0) > 1)
const codes = computed(() => state.discounts.filter((d) => props.ids?.includes(d.id)).map((d) => d.code))
const confirmed = computed(() => !many.value || typed.value.trim() === "DELETE")

function remove() {
  if (props.ids && confirmed.value) actions.deleteDiscounts(props.ids)
  emit("close", true)
}
</script>

<template>
  <AlertDialog :open="!!ids" @update:open="(open) => !open && emit('close', false)">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ many ? `Delete ${codes.length} discounts?` : `Delete ${codes[0]}?` }}</AlertDialogTitle>
        <AlertDialogDescription>
          Customers can't use {{ many ? "these codes" : "this code" }} any more. Orders that already used {{ many ? "them" : "it" }} keep their discount.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <LabelledField v-if="many" label="Type DELETE to confirm">
        <Input v-model="typed" autocomplete="off" :spellcheck="false" />
      </LabelledField>
      <AlertDialogFooter>
        <AlertDialogClose>Keep</AlertDialogClose>
        <AlertDialogClose variant="destructive" :disabled="!confirmed" :data-agent-confirm="`Deletes ${codes.join(', ')}`" @click="remove">Delete</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
