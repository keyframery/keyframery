<script setup lang="ts">
import { computed } from "vue"

import { linkProps, useRouter } from "../router"

const props = defineProps<{ to: string; hash?: string }>()
const router = useRouter()
const link = computed(() => props.hash ? { href: `${router.href(props.to)}#${props.hash}` } : linkProps(router, props.to))
</script>

<template>
  <a v-bind="link"><slot /></a>
</template>
