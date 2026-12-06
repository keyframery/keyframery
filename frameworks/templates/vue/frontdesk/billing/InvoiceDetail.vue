<script setup lang="ts">
import { computed } from "vue"

import { ErrorPage } from "../errors"
import { useStore } from "../store"
import InvoiceRecord from "./InvoiceRecord.vue"

const props = defineProps<{ id: string }>()
const { state } = useStore()
const invoice = computed(() => state.invoices.find((row) => row.id === props.id))
</script>

<template>
  <InvoiceRecord v-if="invoice" :key="id" :invoice="invoice" />
  <ErrorPage v-else code="404" />
</template>
