<script setup lang="ts">
import { Pencil, Plus } from "@lucide/vue"
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import type { Note } from "../data"
import { useT } from "../i18n"
import { icon, LabelledField } from "../kit"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ note?: Note; onSave: (title: string) => void }>()
const t = useT()
const open = ref(false)
const title = ref("")
const error = ref("")

function changeOpen(next: boolean) {
  open.value = next
  if (next) {
    title.value = props.note?.title ?? ""
    error.value = ""
  }
}

function submit() {
  const next = title.value.trim()
  if (!next) {
    error.value = t("Enter a title.")
    return
  }
  try {
    if (next !== props.note?.title) props.onSave(next)
    open.value = false
  } catch {
    error.value = t("Couldn’t save the title. Try again.")
  }
}
</script>

<template>
  <Dialog :open="open" @open-change="changeOpen">
    <DialogTrigger>
      <template #render="{ props }">
        <Button v-bind="props" :variant="note ? 'default' : 'primary'">
          <component :is="note ? Pencil : Plus" v-bind="icon" />
          {{ t(note ? "Rename" : "New note") }}
        </Button>
      </template>
    </DialogTrigger>
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:420px]" initial-focus="input[name=note-title]">
      <form class="flex flex-col gap-5" novalidate @submit.prevent="submit">
        <DialogHeader class="pr-0"><DialogTitle>{{ t(note ? "Rename note" : "New note") }}</DialogTitle></DialogHeader>
        <LabelledField :label="t('Title')" :error="error">
          <Input name="note-title" dir="auto" required :maxlength="160" :value="title" @value-change="(value: string) => { title = value; error = '' }" />
        </LabelledField>
        <DialogFooter class="mt-0">
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary">{{ t(note ? "Save title" : "Create note") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
