<script setup lang="ts">
import { computed } from "vue"
import { ErrorPage } from "../errors"
import { orderByNumber, useStore } from "../store"
import OrderDetail from "./OrderDetail.vue"

defineOptions({ inheritAttrs: false })
const { number } = defineProps<{ number: number }>()
const { state } = useStore()
const order = computed(() => Number.isFinite(number) ? orderByNumber(state, number) : undefined)
</script>

<template>
  <OrderDetail v-if="order" :order="order" />
  <ErrorPage v-else code="404" />
</template>
