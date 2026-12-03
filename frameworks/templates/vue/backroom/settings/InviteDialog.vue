<script setup lang="ts">
import { ref, watch } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import type { Role } from "../data"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"
import { ROLES } from "./roles"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const email = ref("")
const role = ref<Role>("staff")
const error = ref<string | null>(null)
const choices = ROLES.filter((item) => item.value !== "owner").map(({ value, label }) => ({ value, label }))

watch(() => props.open, (open) => {
  if (!open) return
  email.value = ""
  role.value = "staff"
  error.value = null
})

function setEmail(value: string) {
  email.value = value
  error.value = null
}

function submit() {
  const address = email.value.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(address)) {
    error.value = "Enter an email address like name@example.com."
    return
  }
  if (state.team.some((member) => member.email === address)) {
    error.value = "They're already on the team."
    return
  }
  actions.inviteMember(address, role.value)
  emit("close")
}
</script>

<template>
  <Dialog :open="open" @open-change="(next) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form @submit.prevent="submit" novalidate class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>Invite to the team</DialogTitle>
          <DialogDescription>They get an email with a link to set a password. It works for 7 days.</DialogDescription>
        </DialogHeader>
        <LabelledField label="Email" :error="error">
          <Input type="email" autofocus :value="email" @value-change="setEmail" placeholder="name@example.com" />
        </LabelledField>
        <LabelledField label="Role" :hint="ROLES.find((r) => r.value === role)?.hint">
          <Choice
            label="Role"
            :value="role"
            @change="(value) => role = value as Role"
            :options="choices"
          />
        </LabelledField>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit">Send invitation</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
