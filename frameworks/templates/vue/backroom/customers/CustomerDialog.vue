<script setup lang="ts">
import { ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import { iso, type Customer } from "../data"
import { LabelledField } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"

type Form = { name: string; email: string; phone: string; company: string; line1: string; city: string; postcode: string; country: string }

defineOptions({ inheritAttrs: false })
const props = defineProps<{ open: boolean; customer?: Customer }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const router = useRouter()
const empty = (): Form => ({ name: "", email: "", phone: "", company: "", line1: "", city: "", postcode: "", country: "Ireland" })
const form = ref<Form>(empty())
const errors = ref<Partial<Record<keyof Form, string>>>({})
watch(() => [props.open, props.customer] as const, ([open, customer]) => {
  if (!open) return
  errors.value = {}
  form.value = customer ? { name: customer.name, email: customer.email, phone: customer.phone ?? "", company: customer.company ?? "", ...customer.address } : empty()
}, { immediate: true })

const fields = [
  { key: "name", label: "Name", attrs: { autofocus: true, autocomplete: "off" }, wide: true },
  { key: "email", label: "Email", attrs: { type: "email", autocomplete: "off" } },
  { key: "phone", label: "Phone", attrs: { type: "tel", autocomplete: "off" } },
  { key: "company", label: "Shop or gallery (wholesale)", wide: true },
  { key: "line1", label: "Street address", wide: true },
  { key: "city", label: "Town or city" },
  { key: "postcode", label: "Postcode" },
  { key: "country", label: "Country", wide: true },
] satisfies { key: keyof Form; label: string; attrs?: { autofocus?: boolean; autocomplete?: string; type?: string }; wide?: boolean }[]

function submit() {
  const { customer } = props
  const values = form.value
  const email = values.email.trim().toLowerCase()
  const next: typeof errors.value = {}
  if (!values.name.trim()) next.name = "Enter their name."
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) next.email = "Enter an email address like name@example.com."
  else if (state.customers.some((c) => c.email === email && c.id !== customer?.id)) next.email = "A customer with this email already exists."
  if (!values.city.trim()) next.city = "Enter the town or city."
  if (!values.country.trim()) next.country = "Enter the country."
  errors.value = next
  if (Object.keys(next).length) return
  const fields = {
    name: values.name.trim(),
    email,
    phone: values.phone.trim() || undefined,
    company: values.company.trim() || undefined,
    address: { line1: values.line1.trim(), city: values.city.trim(), postcode: values.postcode.trim(), country: values.country.trim() },
  }
  if (customer) actions.updateCustomer(customer.id, fields)
  else {
    const id = `c${Date.now().toString(36)}`
    actions.createCustomer({ id, ...fields, createdAt: iso(Date.now()), tags: fields.company ? ["Wholesale"] : [], note: "", marketing: false })
    router.navigate(`/customers/${id}`)
  }
  emit("close")
}
</script>

<template>
  <Dialog :open="open" @update:open="(next) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:520px]">
      <form class="flex flex-col gap-5" novalidate @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ customer ? `Edit ${customer.name}` : "Add customer" }}</DialogTitle>
          <DialogDescription>{{ customer ? "Changes show on their orders and invoices from now on." : "Add someone who ordered by phone, by email or in person." }}</DialogDescription>
        </DialogHeader>
        <div class="grid gap-3 sm:grid-cols-2">
          <LabelledField
            v-for="field in fields"
            :key="field.key"
            :label="field.label"
            :error="errors[field.key]"
            :class="field.wide ? 'sm:col-span-2' : undefined"
          >
            <Input
              v-model="form[field.key]"
              v-bind="field.attrs ?? {}"
              @update:model-value="errors[field.key] = undefined"
            />
          </LabelledField>
        </div>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit">{{ customer ? "Save" : "Add customer" }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
