<script setup lang="ts">
/* The calendar opens these popovers itself, so move focus in once they show: to the current day, or the first box. */
import { onBeforeUnmount, onMounted, ref } from "vue"

const box = ref<HTMLElement | null>(null)
let frame = 0
onMounted(() => {
  frame = requestAnimationFrame(() => {
    const find = (selector: string) => box.value?.querySelector<HTMLElement>(selector)
    ;(find('[data-slot="calendar-day"][tabindex="0"]') ?? find('[role="checkbox"]'))?.focus()
  })
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div ref="box" class="contents"><slot /></div>
</template>
