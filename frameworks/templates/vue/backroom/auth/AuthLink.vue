<script setup lang="ts">
import { Button } from "@/components/keyframery/button"
import { cn } from "@/lib/utils"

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
      <a @click="linkProps(router, to).onClick($event)" v-bind="props" :href="router.href(to)"><component :is="children" /></a>
    </template>
    <slot />
  </Button>
</template>
