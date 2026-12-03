<script setup lang="ts">
import { computed } from "vue"
import { Badge } from "@/components/keyframery/badge"

import type { Review } from "../data"
import { reviewState } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ review: Review }>()
const status = computed(() => reviewState(props.review))
</script>

<template>
  <Badge v-if="status === 'hidden'" variant="outline" class="text-muted-foreground">Hidden</Badge>
  <Badge v-else-if="status === 'needs_reply'" variant="outline">
    <span aria-hidden="true" class="size-1.5 rounded-full bg-[var(--chart-4)]" />
    Needs reply
  </Badge>
  <Badge v-else variant="secondary">Published</Badge>
</template>
