<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue"

import { useApproval } from "@/components/keyframery/approval"
import { parts } from "@/components/keyframery/approval/primitive"
import { Button } from "@/components/keyframery/button"

import { useT } from "../i18n"
import AskRunControls from "./AskRunControls.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ label: string; destructive: boolean; onEscape?: () => void; approveAll?: () => void }>()
const { api } = useApproval()
const t = useT()
const actions = ref<HTMLDivElement | null>(null)
let cleanup: (() => void) | undefined

onMounted(() => {
  const box = actions.value
  const button = box?.querySelector<HTMLButtonElement>('[data-action="deny"]')
  if (!box || !button) return
  const doc = button.ownerDocument
  const previous = doc.activeElement
  const focus = () => button.focus({ preventScroll: !button.closest('[aria-modal="true"],[data-ask-compact]') })
  focus()
  const frame = doc.defaultView?.requestAnimationFrame(() => {
    if (!box.contains(doc.activeElement)) focus()
  })
  // The approval may be inside a menu. Leave the key on its button, not the menu's roving focus.
  const ownKeys = (event: KeyboardEvent) => { if (event.key !== "Escape") event.stopPropagation() }
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !props.onEscape) return
    event.preventDefault()
    event.stopImmediatePropagation()
    props.onEscape()
  }
  box.addEventListener("keydown", ownKeys)
  doc.defaultView?.addEventListener("keydown", escape, true)
  cleanup = () => {
    if (frame !== undefined) doc.defaultView?.cancelAnimationFrame(frame)
    box.removeEventListener("keydown", ownKeys)
    doc.defaultView?.removeEventListener("keydown", escape, true)
    if ((box.contains(doc.activeElement) || doc.activeElement === doc.body) && previous instanceof HTMLElement && previous.isConnected) {
      previous.focus({ preventScroll: true })
    }
  }
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <parts.Actions class="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-border bg-muted/35 px-2.5 py-2">
    <div ref="actions" class="contents">
      <AskRunControls />
      <div class="ms-auto flex items-center gap-1.5">
        <Button type="button" size="sm" data-action="deny" @click="(event: MouseEvent) => api.pressDeny(event)">{{ t("Decline") }}</Button>
        <Button type="button" size="sm" :variant="props.destructive ? 'destructive' : 'primary'" data-action="approve" @click="(event: MouseEvent) => api.approve(event)">
          {{ props.label }}
        </Button>
      </div>
      <div v-if="props.approveAll" class="flex basis-full justify-end">
        <Button type="button" size="sm" variant="ghost" class="text-muted-foreground hover:text-foreground" @click="props.approveAll()">
          {{ t("Approve all for this task") }}
        </Button>
      </div>
    </div>
  </parts.Actions>
</template>
