<script setup lang="ts">
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"

import { linkProps, useRouter } from "../router"

defineOptions({ inheritAttrs: false })
defineProps<{ to: string }>()
const router = useRouter()
</script>

<template>
  <Button v-if="router.canOpen(to)" size="sm">
    <template #render="{ props, children }">
      <a v-bind="mergeProps(props, linkProps(router, to))"><component :is="children" /></a>
    </template>
    <slot />
  </Button>
</template>
