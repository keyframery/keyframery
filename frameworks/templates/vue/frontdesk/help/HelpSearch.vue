<script setup lang="ts">
import { Search } from "@lucide/vue"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/keyframery/input-group"

import { icon } from "../kit"

defineProps<{ label: string; value: string }>()
const emit = defineEmits<{ change: [value: string] }>()
</script>

<template>
  <InputGroup class="max-w-xl bg-background [--input-group-height:2.75rem]">
    <InputGroupAddon><Search v-bind="icon" /></InputGroupAddon>
    <InputGroupInput type="search" :aria-label="label" :placeholder="`${label}…`" :value="value" @input="emit('change', ($event.target as HTMLInputElement).value)" />
  </InputGroup>
</template>
