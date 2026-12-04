<script setup lang="ts">
import { mergeProps } from "vue"
import { Button } from "@/components/keyframery/button"
import { cn } from "@/lib/utils"
import { linkLook } from "../kit"
import { linkProps, useRouter } from "../router"

defineOptions({ inheritAttrs: false })
defineProps<{ to: string; label?: string }>()
const router = useRouter()
</script>

<template>
  <span v-if="!router.exists(to)" v-bind="$attrs"><slot /></span>
  <Button v-else v-bind="$attrs" variant="ghost" size="sm" :aria-label="label" :class="cn(linkLook, 'justify-start', $attrs.class as string | undefined)">
    <template #render="{ props, children }">
      <a v-bind="mergeProps(props, linkProps(router, to))"><component :is="children" /></a>
    </template>
    <slot />
  </Button>
</template>
