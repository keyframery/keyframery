<script setup lang="ts">
import { Rating } from "@/components/keyframery/rating"
import { cn } from "@/lib/utils"
import { useAttrs } from "vue"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ value: number; size?: "sm" | "md" }>(), { size: "sm" })
const attrs = useAttrs()
</script>

<template>
  <Rating
    :value="value"
    read-only
    :get-value-label="(v: number, max: number) => `Rated ${Math.round(v * 10) / 10} out of ${max}`"
    :class="cn(size === 'sm' ? '[--rating-gap:0px] [--rating-icon-size:0.875rem] [--rating-size:0.9375rem]' : '[--rating-gap:1px] [--rating-icon-size:1.125rem] [--rating-size:1.25rem]', typeof attrs.class === 'string' ? attrs.class : undefined)"
  />
</template>
