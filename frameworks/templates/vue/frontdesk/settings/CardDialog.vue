<script setup lang="ts">
import { reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import { NOW } from "../data"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const t = useT()
const draft = reactive({ number: "", expiry: "", cvc: "" })
type Key = keyof typeof draft
const errors = ref<Partial<Record<Key, string>>>({})

function isValidCard(digits: string) {
  const sum = [...digits].reverse().reduce((total, char, index) => {
    const value = Number(char) * (index % 2 ? 2 : 1)
    return total + (value > 9 ? value - 9 : value)
  }, 0)
  return digits.length >= 13 && digits.length <= 19 && sum % 10 === 0 && !/^0+$/.test(digits)
}

function submit() {
  const digits = draft.number.replace(/\D/g, "")
  const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(draft.expiry.trim())
  const next: typeof errors.value = {}
  if (!/^[\d -]+$/.test(draft.number) || !isValidCard(digits)) next.number = t("Enter a valid test card number.")
  if (!match || Date.UTC(2000 + Number(match[2]), Number(match[1])) <= NOW) next.expiry = t("Enter a future date as MM/YY.")
  if (!/^\d{3,4}$/.test(draft.cvc)) next.cvc = t("Enter three or four digits.")
  errors.value = next
  if (Object.keys(next).length || !match) return
  const brand = digits.startsWith("4") ? "Visa" : /^5[1-5]/.test(digits) ? "Mastercard" : /^3[47]/.test(digits) ? "American Express" : t("Card")
  actions.addPaymentMethod({ brand, last4: digits.slice(-4), expiry: `${match[1]}/${match[2]}` })
  emit("close")
}
function set(key: Key, event: Event) {
  draft[key] = (event.target as HTMLInputElement).value
  errors.value = { ...errors.value, [key]: "" }
}
const fields = [
  { key: "number", label: "Card number", placeholder: "4242 4242 4242 4242", max: 24, class: "col-span-2" },
  { key: "expiry", label: "Expiry", placeholder: "MM/YY", max: 7, class: undefined },
  { key: "cvc", label: "Security code", placeholder: "123", max: 4, class: undefined },
] as const
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Add payment method") }}</DialogTitle>
          <DialogDescription>{{ t("Use test card 4242 4242 4242 4242, a future expiry and any three digits.") }}</DialogDescription>
        </DialogHeader>
        <div class="grid grid-cols-2 gap-3">
          <LabelledField v-for="field in fields" :key="field.key" :label="t(field.label)" :error="errors[field.key]" :class="field.class">
            <Input dir="ltr" inputmode="numeric" autocomplete="off" :placeholder="field.key === 'expiry' ? t('MM/YY') : field.placeholder" :maxlength="field.max" :value="draft[field.key]" @input="set(field.key, $event)" />
          </LabelledField>
        </div>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :data-agent-confirm="`Adds a payment method ending ${draft.number.replace(/\D/g, '').slice(-4)}`">{{ t("Save card") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
