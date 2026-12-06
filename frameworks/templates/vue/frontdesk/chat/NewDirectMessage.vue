<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { useRouter } from "../router"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: [] }>()
const t = useT()
const router = useRouter()
const { state, actions } = useStore()
const other = ref<string | null>(null)
const error = ref("")
const memberId = computed(() => me(state)?.id)
const available = computed(() => state.team
  .filter((member) => member.id !== memberId.value && member.status === "active")
  .map((member) => ({ value: member.id, label: member.name }))
  .sort((a, b) => a.label.localeCompare(b.label)))

function submit() {
  if (!other.value) return
  try {
    const id = actions.startDirectMessage(other.value)
    emit("close")
    router.navigate(`/chat/dm/${encodeURIComponent(id)}`)
  } catch (problem) {
    error.value = problem instanceof Error ? problem.message : t("The message couldn’t be sent. Try again.")
  }
}
</script>

<template>
  <Dialog open @open-change="(next) => { if (!next) emit('close') }">
    <DialogBackdrop />
    <DialogContent>
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <DialogHeader><DialogTitle>{{ t("New direct message") }}</DialogTitle></DialogHeader>
        <LabelledField :label="t('Choose a teammate')" :error="error">
          <Choice :label="t('Choose a teammate')" :placeholder="t('Choose a teammate')" :value="other" :options="available" @change="(value) => { error = ''; other = value }" />
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button variant="primary" type="submit" :disabled="!other">{{ t("Open conversation") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
