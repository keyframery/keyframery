<script setup lang="ts">
import { computed } from "vue"
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"
import { RadioGroup } from "@/components/keyframery/radio"
import { type Address } from "../data"
import { money } from "../format"
import { LabelledField } from "../kit"
import RadioTile from "./RadioTile.vue"

defineOptions({ inheritAttrs: false })

type Ship = "standard" | "collect"

const {
  ship,
  setShip,
  address,
  setAddress,
  errors,
  options,
} = defineProps<{
  ship: Ship
  setShip: (ship: Ship) => void
  address: Address | null
  setAddress: (next: Address) => void
  errors: Record<string, string>
  options: { value: Ship; label: string; cost: number }[]
}>()
const destination = computed(() => address ?? { line1: "", city: "", postcode: "", country: "Ireland" })
const fields: { key: keyof Address; label: string; className?: string }[] = [
  { key: "line1", label: "Street address", className: "sm:col-span-2" },
  { key: "city", label: "Town or city" },
  { key: "postcode", label: "Postcode" },
  { key: "country", label: "Country", className: "sm:col-span-2" },
]
</script>

<template>
  <CardHeader>
    <CardTitle>Shipping</CardTitle>
    <CardDescription>The customer's address is filled in; change it for a gift.</CardDescription>
  </CardHeader>
  <CardContent class="flex flex-col gap-5">
    <RadioGroup aria-label="Delivery" :value="ship" @value-change="(v: unknown) => setShip(v as Ship)" class="grid gap-2 sm:grid-cols-2">
      <RadioTile v-for="option in options" :key="option.value" :value="option.value" :title="option.label" :hint='option.cost ? money(option.cost) : "Free"' />
    </RadioGroup>
    <div class="grid gap-3 sm:grid-cols-2">
      <LabelledField
        v-for="{ key, label, className } in fields"
        :key="key"
        :class="className"
        :label="label"
        :error="errors[key]"
      >
        <Input :value="destination[key]" :disabled="ship === 'collect'" @value-change="(next: string) => setAddress({ ...destination, [key]: next })" />
      </LabelledField>
    </div>
  </CardContent>
</template>
