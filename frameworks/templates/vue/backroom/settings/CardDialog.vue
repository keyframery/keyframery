<script setup lang="ts">
import { ref, watch } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const emptyForm = { number: "", expiry: "", cvc: "" }
const form = ref({ ...emptyForm })
const errors = ref<Record<string, string>>({})
watch(() => props.open, (open) => {
  if (!open) return
  form.value = { ...emptyForm }
  errors.value = {}
})

function setField(key: keyof typeof emptyForm, value: string) {
  form.value[key] = value
  errors.value[key] = ""
}

function luhn(digits: string) {
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i])
    if (i % 2) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2
    sum += digit
  }
  return sum % 10 === 0
}

function submit() {
  const digits = form.value.number.replace(/\D/g, "")
  const [mm, yy] = form.value.expiry.split("/").map(Number)
  const next: Record<string, string> = {}
  if (digits.length < 13 || !luhn(digits)) next.number = "That card number isn't valid. Try 4242 4242 4242 4242."
  if (!mm || mm > 12 || !yy || new Date(2000 + yy, mm) < new Date()) next.expiry = "Enter a date in the future, like 08/29."
  if (!/^\d{3,4}$/.test(form.value.cvc)) next.cvc = "Three or four digits."
  errors.value = next
  if (Object.keys(next).length) return
  const brand = digits.startsWith("4") ? "Visa" : /^5[1-5]/.test(digits) ? "Mastercard" : digits.startsWith("3") ? "American Express" : "Card"
  const expiry = `${String(mm).padStart(2, "0")}/${String(yy).padStart(2, "0")}`
  actions.setAccount({ card: { brand, last4: digits.slice(-4), expiry } }, "Card replaced")
  emit("close")
}
</script>

<template>
  <Dialog :open="open" @open-change="(next) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form @submit.prevent="submit" novalidate class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>Replace card</DialogTitle>
          <DialogDescription>The next bill goes to the new card.</DialogDescription>
        </DialogHeader>
        <div class="grid grid-cols-2 gap-3">
          <LabelledField label="Card number" :error="errors.number" class="col-span-2">
            <Input :value="form.number" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" autofocus @value-change="(value) => setField('number', value)" />
          </LabelledField>
          <LabelledField label="Expires" :error="errors.expiry">
            <Input :value="form.expiry" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" @value-change="(value) => setField('expiry', value)" />
          </LabelledField>
          <LabelledField label="Security code" :error="errors.cvc">
            <Input :value="form.cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" @value-change="(value) => setField('cvc', value)" />
          </LabelledField>
        </div>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit">Save card</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
