<script setup lang="ts">
import { computed } from "vue"

import { ErrorPage } from "../errors"
import { useStore } from "../store"
import TicketDetail from "./TicketDetail.vue"

const props = defineProps<{ id: string }>()
const { state } = useStore()
const ticket = computed(() => state.tickets.find((row) => row.id === props.id))
</script>

<template>
  <TicketDetail v-if="ticket" :ticket="ticket" />
  <ErrorPage v-else code="404" />
</template>
