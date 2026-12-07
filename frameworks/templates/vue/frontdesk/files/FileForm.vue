<script setup lang="ts">
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import { useT } from "../i18n"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ title: string; description: string; verb: string; disabled?: boolean; pending?: boolean; confirm?: string }>()
const emit = defineEmits<{ close: []; save: [] }>()
const t = useT()

function submit() {
  if (!props.disabled && !props.pending) emit("save")
}
</script>

<template>
  <Dialog open @open-change="(open: boolean) => { if (!open && !pending) emit('close') }">
    <DialogBackdrop />
    <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription class="wrap-break-word">{{ description }}</DialogDescription>
      </DialogHeader>
      <form class="grid min-w-0 gap-4" @submit.prevent="submit">
        <slot />
        <DialogFooter>
          <DialogClose :disabled="pending">{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :disabled="disabled || pending" :data-agent-confirm="confirm">{{ verb }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
