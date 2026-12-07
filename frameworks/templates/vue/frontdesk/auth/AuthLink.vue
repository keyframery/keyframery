<script setup lang="ts">
import { mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { cn } from "@/lib/utils"

import { authAddress } from "../auth"
import { linkLook } from "../kit"
import { linkProps, useRouter } from "../router"

defineOptions({ inheritAttrs: false })
defineProps<{ to: string }>()
defineSlots<{ default(): unknown }>()
const router = useRouter()
</script>

<template>
  <Button variant="ghost" size="sm" :class="cn(linkLook, 'font-medium text-foreground')">
    <template #render="{ props, children }">
      <a v-bind="mergeProps(props, linkProps(router, authAddress(router, to)))"><component :is="children" /></a>
    </template>
    <slot />
  </Button>
</template>
