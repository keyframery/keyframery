<script setup lang="ts">
import { SlidersHorizontal } from "@lucide/vue"
import { ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { NumberInput, NumberInputControl, NumberInputGroup } from "@/components/keyframery/number-input"
import { Switch } from "@/components/keyframery/switch"

import type { Row } from "../inventory"
import { icon, LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ row: Row | null }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const own = ref(false)
const value = ref<number | null>(null)
watch(() => props.row, (row) => {
  if (!row) return
  own.value = row.ownAlert
  value.value = row.alertAt
}, { immediate: true })

function save() {
  if (!props.row) return
  actions.setLowStockAt(props.row.variant.id, own.value ? (value.value ?? 0) : null)
  emit("close")
}
</script>

<template>
  <Dialog :open="!!row" @update:open="(open) => !open && emit('close')">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:440px]">
      <form novalidate class="flex flex-col gap-5" @submit.prevent="save">
        <DialogHeader>
          <DialogTitle>Low-stock level</DialogTitle>
          <DialogDescription>{{ row ? `${row.product.name}, ${row.title}. At this many or fewer, it shows as running low and you get a notification.` : "" }}</DialogDescription>
        </DialogHeader>
        <label class="flex items-center justify-between gap-4 text-[13px]">
          <span class="flex flex-col gap-0.5">
            <span class="font-medium">Its own level</span>
            <span class="text-[12px] text-muted-foreground">Off: the store's setting, {{ state.settings.lowStockAt }} or fewer.</span>
          </span>
          <Switch :checked="own" aria-label="Use its own low-stock level" @update:checked="own = $event === true" />
        </label>
        <LabelledField v-if="own" label="Running low at">
          <NumberInput v-model:value="value" :min="0" :max="99" :step="1">
            <NumberInputGroup>
              <NumberInputControl aria-label="Running low at" />
            </NumberInputGroup>
          </NumberInput>
        </LabelledField>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit">
            <SlidersHorizontal v-bind="icon" />
            Save level
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
