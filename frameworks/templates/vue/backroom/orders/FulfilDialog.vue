<script setup lang="ts">
import { shallowRef, watch } from "vue"
import { Truck } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Switch } from "@/components/keyframery/switch"
import type { Order } from "../data"
import { plural } from "../format"
import { Choice, icon, itemsIn, LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })

/* ------------------------------------------------------------------ the flows */

const CARRIERS = [
  { value: "An Post", label: "An Post, tracked" },
  { value: "DHL", label: "DHL Express" },
  { value: "DPD", label: "DPD" },
]

const { order, onClose } = defineProps<{ order: Order | null; onClose: () => void }>()
const { actions } = useStore()
const carrier = shallowRef("An Post")
const tracking = shallowRef("")
const notify = shallowRef(true)
const error = shallowRef<string | null>(null)
watch(() => order, (opening) => {
  if (!opening) return
  carrier.value = opening.address.country === "Ireland" ? "An Post" : "DHL"
  tracking.value = ""
  notify.value = true
  error.value = null
}, { immediate: true })

function updateTracking(next: string) {
  tracking.value = next
  error.value = null
}
function submit(event: SubmitEvent) {
  event.preventDefault()
  if (!order) return
  const value = tracking.value.trim().toUpperCase()
  if (value.length < 8) {
    error.value = "Enter the tracking number from the label: at least 8 letters and digits."
    return
  }
  actions.fulfilOrder(order.number, { carrier: carrier.value, tracking: value, notify: notify.value })
  onClose()
}
</script>

<template>
  <Dialog :open="!!order" @open-change="(open: boolean) => !open && onClose()">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:460px]">
      <form @submit="submit" class="flex flex-col gap-5" novalidate>
        <DialogHeader>
          <DialogTitle>Fulfil order #{{ order?.number }}</DialogTitle>
          <DialogDescription>{{ order ? `${plural(itemsIn(order), "print")} to ${order.address.city}, ${order.address.country}.` : "" }}</DialogDescription>
        </DialogHeader>
        <LabelledField label="Carrier"><Choice label="Carrier" :value="carrier" @change="carrier = $event" :options="CARRIERS" /></LabelledField>
        <LabelledField label="Tracking number" :error="error" hint="From the shipping label.">
          <Input
            :value="tracking"
            autofocus
            autocomplete="off"
            :spellcheck="false"
            :placeholder='carrier === "An Post" ? "CE123456789IE" : "1234567890"'
            @value-change="updateTracking"
          />
        </LabelledField>
        <label class="flex items-center justify-between gap-4 text-[13px]">
          <span class="flex flex-col gap-0.5">
            <span class="font-medium">Email the customer</span><span class="text-[12px] text-muted-foreground">Sends the tracking link.</span>
          </span>
          <Switch v-model:checked="notify" />
        </label>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit">
            <Truck v-bind="icon" />
            Fulfil order
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
