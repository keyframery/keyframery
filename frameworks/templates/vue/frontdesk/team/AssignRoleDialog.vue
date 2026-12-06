<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import type { Member, Role } from "../data"
import { translate, useLanguage } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { usePeopleT } from "../people-strings"
import { useStore } from "../store"

const props = defineProps<{ role: Role; candidates: Member[] }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = usePeopleT()
const language = useLanguage()
const memberId = ref<string | null>(null)
const error = ref("")
const member = computed(() => props.candidates.find((candidate) => candidate.id === memberId.value))
const previous = computed(() => state.roles.find((entry) => entry.id === member.value?.role))
const roleName = computed(() => translate(language.value, props.role.name))

function assign() {
  if (!member.value) return
  try {
    actions.changeRole(member.value.id, props.role.id)
    emit("close")
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("The role could not be assigned.")
  }
}
</script>

<template>
  <Dialog :open="true" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <DialogBackdrop />
    <DialogContent>
      <div class="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle>{{ t("Assign {role}", { role: roleName }) }}</DialogTitle>
          <DialogDescription>{{ t("Choose a teammate. Their access changes immediately.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('User')" :hint="member && previous ? `${member.name}: ${translate(language, previous.name)} → ${roleName}` : undefined" :error="error">
          <Choice :label="t('User')" :options="candidates.map((candidate) => ({ value: candidate.id, label: candidate.name }))" :value="memberId"
            :placeholder="t('Choose a user')" @change="(value) => { memberId = value; error = '' }" />
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button variant="primary" :disabled="!member" :data-agent-confirm="member ? `Changes ${member.name}’s workspace role to ${role.name}` : undefined" @click="assign">{{ t("Assign role") }}</Button>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
</template>
