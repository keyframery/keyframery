<script setup lang="ts">
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxItems, ComboboxList, ComboboxTrigger } from "@/components/keyframery/combobox"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { LabelledField } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const router = useRouter()
const customerId = ref<string | null>(null)
const subject = ref("")
const text = ref("")
const errors = ref<Record<string, string>>({})

watch(() => props.open, (open) => {
  if (!open) return
  customerId.value = null
  subject.value = ""
  text.value = ""
  errors.value = {}
})

const items = computed(() => [...state.customers]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((customer) => ({ value: customer.id, label: customer.company ? `${customer.name}, ${customer.company}` : customer.name })),
)

function setCustomer(value: unknown) {
  customerId.value = typeof value === "string" ? value : null
  errors.value.customer = ""
}

function setSubject(value: string) {
  subject.value = value
  errors.value.subject = ""
}

function setText(value: string) {
  text.value = value
  errors.value.text = ""
}

function submit() {
  const next: Record<string, string> = {}
  if (!customerId.value) next.customer = "Choose who to write to."
  if (!subject.value.trim()) next.subject = "Add a subject."
  if (!text.value.trim()) next.text = "Write a message."
  errors.value = next
  if (Object.keys(next).length || !customerId.value) return

  const id = actions.startConversation(customerId.value, subject.value.trim(), text.value.trim())
  emit("close")
  router.navigate(`/inbox/${id}`)
}
</script>

<template>
  <Dialog :open="open" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:520px]">
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>New message</DialogTitle>
          <DialogDescription>It goes by email from hello@tidelineprints.com. Their reply comes back here.</DialogDescription>
        </DialogHeader>
        <LabelledField label="To" :error="errors.customer">
          <Combobox :items="items" :value="customerId" @value-change="setCustomer">
            <ComboboxControl>
              <ComboboxInput placeholder="Search customers" aria-label="To" />
              <ComboboxTrigger aria-label="Show customers" />
            </ComboboxControl>
            <ComboboxContent>
              <ComboboxEmpty>No customer has that name.</ComboboxEmpty>
              <ComboboxList v-slot="{ state: list }"><ComboboxItems :items="list.items" /></ComboboxList>
            </ComboboxContent>
          </Combobox>
        </LabelledField>
        <LabelledField label="Subject" :error="errors.subject"><Input :value="subject" @value-change="setSubject" /></LabelledField>
        <LabelledField label="Message" :error="errors.text"><Textarea :rows="5" :value="text" @value-change="setText" /></LabelledField>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit">Send</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
