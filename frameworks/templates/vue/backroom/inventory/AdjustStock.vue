<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { NumberInput, NumberInputControl, NumberInputGroup } from "@/components/keyframery/number-input"
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/keyframery/popover"
import { cn } from "@/lib/utils"

import { currentAsk, subscribeAsk } from "../agent"
import { count, day } from "../format"
import { REASONS, stockAfter, type Row } from "../inventory"
import { Choice, LabelledField } from "../kit"
import { type StockReason, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ row: Row; open: boolean }>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()
const { actions } = useStore()
/* While the assistant waits for the person to allow a change, the question sits outside the popover. Pressing
   Allow or Don't allow must not close it, or the form the assistant is saving goes away. */
const asking = ref(false)
onBeforeUnmount(subscribeAsk(() => {
  if (currentAsk()) asking.value = true
  else setTimeout(() => (asking.value = false))
}))
const reason = ref<StockReason>("received")
const quantity = ref<number | null>(null)
const error = ref<string | null>(null)
watch(() => [props.open, props.row.incomingUnits, props.row.available] as const, ([open, incoming, available]) => {
  if (!open) return
  reason.value = incoming ? "received" : "recount"
  quantity.value = incoming || available
  error.value = null
}, { immediate: true })

const meta = computed(() => REASONS.find((r) => r.value === reason.value)!)
const to = computed(() => quantity.value === null ? props.row.available : stockAfter(props.row.available, reason.value, quantity.value))
const name = computed(() => `${props.row.product.name}, ${props.row.title}`)
const hint = computed(() => {
  const shipment = reason.value === "received" && props.row.incoming.find((i) => i.quantity === quantity.value)
  return shipment ? `Books in the ${quantity.value} due ${day(shipment.expected)}.` : meta.value.hint
})

function setReason(next: string) {
  reason.value = next as StockReason
  quantity.value = next === "recount" ? props.row.available : next === "received" && props.row.incomingUnits ? props.row.incomingUnits : 1
  error.value = null
}

function save() {
  const amount = quantity.value
  if (amount === null) {
    error.value = "Enter a number."
    return
  }
  if (to.value === props.row.available) {
    error.value = reason.value === "recount" ? "That's the number in stock already." : "Enter a number other than 0."
    return
  }
  /* A matching incoming shipment is booked in at the same time, so it isn't counted twice. */
  const shipment = reason.value === "received" ? props.row.incoming.find((i) => i.quantity === Math.abs(Math.round(amount))) : undefined
  actions.adjustStock(props.row.variant.id, reason.value, amount, shipment?.id)
  emit("update:open", false)
}
</script>

<template>
  <span class="flex items-center justify-end gap-2">
    <Badge v-if="row.level !== 'ok'" variant="outline" :class="row.level === 'out' ? 'text-destructive' : ''">
      <span aria-hidden="true" :class="cn('size-1.5 rounded-full', row.level === 'out' ? 'bg-destructive' : 'bg-[var(--chart-4)]')" />
      {{ row.level === "out" ? "Out" : "Low" }}
    </Badge>
    <Popover :open="open" :dismissible="!asking" @update:open="emit('update:open', $event)">
      <PopoverTrigger :aria-label="`Adjust stock, ${name}, ${row.available} available`">
        <template #render="{ props: trigger }">
          <Button v-bind="trigger" size="sm" class="min-w-14 justify-end px-2.5 tabular-nums">{{ count(row.available) }}</Button>
        </template>
      </PopoverTrigger>
      <PopoverContent align="end" class="w-[min(320px,calc(100vw-16px))]">
        <form novalidate class="flex flex-col gap-4" @submit.prevent="save">
          <div class="flex flex-col gap-1">
            <PopoverTitle class="text-[14px] font-semibold">Adjust stock</PopoverTitle>
            <PopoverDescription class="text-[12px] text-muted-foreground">{{ name }}</PopoverDescription>
          </div>
          <LabelledField label="Reason">
            <Choice label="Reason" :value="reason" :options="REASONS" @change="setReason" />
          </LabelledField>
          <LabelledField :label="meta.field" :hint="hint" :error="error">
            <NumberInput v-model:value="quantity" :min="reason === 'correction' ? undefined : 0" :step="1" @update:value="error = null">
              <NumberInputGroup>
                <NumberInputControl :aria-label="meta.field" />
              </NumberInputGroup>
            </NumberInput>
          </LabelledField>
          <div class="flex items-center justify-between gap-3 border-t border-border pt-3">
            <span class="text-[12px] text-muted-foreground tabular-nums" aria-live="polite">
              {{ count(row.available) }} → <span :class="cn('font-medium', to === row.available ? '' : 'text-foreground')">{{ count(to) }}</span> available
            </span>
            <span class="flex items-center gap-2">
              <Button size="sm" variant="ghost" @click="emit('update:open', false)">Cancel</Button>
              <Button size="sm" variant="primary" type="submit" :data-agent-confirm="to < row.available ? `Takes stock away from ${name}` : undefined">Save</Button>
            </span>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  </span>
</template>
