<script setup lang="ts">
import { computed } from "vue"
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxList, ComboboxTrigger } from "@/components/keyframery/combobox"
import { LabelledField } from "../kit"
import { useStore } from "../store"
import CustomerCard from "./CustomerCard.vue"

defineOptions({ inheritAttrs: false })

const { customerId, error } = defineProps<{ customerId: string | null; error?: string }>()
const emit = defineEmits<{ change: [id: string | null] }>()
const { state } = useStore()
const items = computed(() => [...state.customers].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.id, label: c.company ? `${c.name}, ${c.company}` : c.name })))
const chosen = computed(() => state.customers.find((c) => c.id === customerId))
</script>

<template>
  <CardHeader>
    <CardTitle>Who is it for?</CardTitle>
    <CardDescription>Wholesale customers get trade prices and insured courier delivery.</CardDescription>
  </CardHeader>
  <CardContent class="flex flex-col gap-4">
    <LabelledField label="Customer" :error="error">
      <Combobox :items="items" :value="customerId" @value-change="(v: unknown) => emit('change', typeof v === 'string' ? v : null)">
        <ComboboxControl>
          <ComboboxInput placeholder="Search by name or shop" aria-label="Customer" />
          <ComboboxTrigger aria-label="Show customers" />
        </ComboboxControl>
        <ComboboxContent>
          <ComboboxEmpty>No customer has that name.</ComboboxEmpty>
          <ComboboxList />
        </ComboboxContent>
      </Combobox>
    </LabelledField>
    <CustomerCard v-if="chosen" :customer="chosen" />
  </CardContent>
</template>
