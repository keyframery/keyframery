<script setup lang="ts">
import { onMounted, onScopeDispose, ref } from "vue"

import { KanbanColumnBody } from "@/components/keyframery/kanban"

defineProps<{ value: string }>()
const body = ref<HTMLElement>()

function markOverflow(el: HTMLElement) {
  el.toggleAttribute("data-overflow-end", el.scrollHeight - el.scrollTop - el.clientHeight > 1)
}
function captureBody(node: unknown) {
  if (node instanceof HTMLElement) body.value = node
}
let observer: ResizeObserver | undefined
onMounted(() => {
  const element = body.value
  if (!element) return
  observer = new ResizeObserver(() => markOverflow(element))
  observer.observe(element)
  if (element.firstElementChild) observer.observe(element.firstElementChild)
  markOverflow(element)
})
onScopeDispose(() => observer?.disconnect())
</script>

<template>
  <KanbanColumnBody :value="value" class="data-[overflow-end]:[mask-image:linear-gradient(to_bottom,black_calc(100%_-_18px),transparent)]">
    <template #render="{ props, children }">
      <div v-bind="props" :ref="captureBody" @scroll="(event) => markOverflow(event.currentTarget as HTMLElement)"><component :is="children" /></div>
    </template>
    <slot />
  </KanbanColumnBody>
</template>
