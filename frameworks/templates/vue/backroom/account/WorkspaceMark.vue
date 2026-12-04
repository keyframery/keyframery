<script setup lang="ts">
import { FlaskConical } from "@lucide/vue"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ id: string; size?: "sm" | "md" }>(), { size: "md" })

/* Each store's own picture is a crop of one of its prints. The sandbox has none. */
const photos: Record<string, string | undefined> = { tideline: "/demo/coast-5.jpg", wholesale: "/demo/canal.jpg" }
</script>

<template>
  <span aria-hidden="true" class="relative grid shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]" :class="size === 'sm' ? 'size-6 rounded-[7px]' : 'size-8 rounded-[9px]'">
    <img v-if="photos[id]" :src="photos[id]" alt="" class="absolute inset-0 size-full object-cover" />
    <FlaskConical v-else :size="14" :stroke-width="1.75" />
  </span>
</template>
