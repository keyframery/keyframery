<script setup lang="ts">
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<{ src: string }>()
</script>

<template>
  <img :src="src" alt="" loading="lazy" decoding="async" :class="cn('size-10 shrink-0 rounded-[8px] object-cover ring-1 ring-black/5 dark:ring-white/10', $attrs.class as string | undefined)" />
</template>
