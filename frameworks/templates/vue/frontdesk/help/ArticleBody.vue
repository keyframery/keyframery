<script setup lang="ts">
import { computed } from "vue"

const props = defineProps<{ body: string }>()
const blocks = computed(() => Array.from(props.body.matchAll(/<(h2|p|ol)>([\s\S]*?)<\/\1>/gi)))
const text = (value: string) => value.replace(/<[^>]*>/g, "")
const steps = (value: string) => Array.from(value.matchAll(/<li>([\s\S]*?)<\/li>/gi), ([, step]) => text(step))
</script>

<template>
  <div lang="en" dir="auto" class="max-w-[70ch] space-y-3 pt-5 text-[14px] leading-relaxed">
    <template v-if="blocks.length">
      <template v-for="([, tag, value], index) in blocks" :key="`${tag}-${index}`">
        <h2 v-if="tag === 'h2'" class="pt-1 text-[16px] font-semibold tracking-tight">{{ text(value) }}</h2>
        <ol v-else-if="tag === 'ol'" class="list-decimal space-y-2 ps-5">
          <li v-for="(step, stepIndex) in steps(value)" :key="stepIndex">{{ step }}</li>
        </ol>
        <p v-else>{{ text(value) }}</p>
      </template>
    </template>
    <p v-else>{{ text(body) }}</p>
  </div>
</template>
