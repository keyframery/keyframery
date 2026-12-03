<script setup lang="ts">
import { Copy } from "@lucide/vue"
import { ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@/components/keyframery/file-input"

import { parseCsv, TEMPLATE } from "../discounts"
import type { Discount } from "../extras"
import { count, plural } from "../format"
import { downloadText, icon } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const parsed = ref<{ name: string; list: Discount[]; skipped: string[] } | null>(null)
const error = ref<string | null>(null)
const files: File[] = []
watch(() => props.open, (open) => {
  if (!open) return
  parsed.value = null
  error.value = null
})

async function readFiles(next: File[]) {
  const file = next[0]
  if (!file) return
  const result = parseCsv(await file.text())
  error.value = result.list.length ? null : "No discounts found. Check the file against the template."
  parsed.value = { name: file.name, ...result }
}

function importDiscounts() {
  if (!parsed.value?.list.length) return
  actions.importDiscounts(parsed.value.list)
  emit("close")
}
</script>

<template>
  <Dialog :open="open" @update:open="(next) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:500px]">
      <div class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>Import discounts</DialogTitle>
          <DialogDescription>A CSV with one code per line, in the same columns Export writes. A code that already exists is replaced.</DialogDescription>
        </DialogHeader>
        <FileInput
          accept=".csv,text/csv"
          :max-size="1_000_000"
          :value="files"
          @value-change="readFiles"
          @reject="error = 'Choose a CSV file under 1 MB.'"
        >
          <FileInputDropzone class="py-6">
            <p class="mb-3 text-[13px] text-muted-foreground">{{ parsed ? `${parsed.name}: ${plural(parsed.list.length, "discount")} ready` : "Drop a CSV file here" }}</p>
            <FileInputTrigger>Choose a file</FileInputTrigger>
          </FileInputDropzone>
        </FileInput>
        <p v-if="error" class="text-[12px] text-destructive">{{ error }}</p>
        <ul v-if="parsed?.skipped.length" class="flex flex-col gap-1 rounded-[10px] bg-muted/70 p-3 text-[12px] text-muted-foreground">
          <li v-for="message in parsed.skipped.slice(0, 4)" :key="message">{{ message }}</li>
          <li v-if="parsed.skipped.length > 4">and {{ parsed.skipped.length - 4 }} more lines skipped</li>
        </ul>
        <DialogFooter class="sm:justify-between">
          <Button variant="ghost" @click="downloadText('discounts-template.csv', TEMPLATE)">
            <Copy v-bind="icon" />
            Download the template
          </Button>
          <div class="flex gap-2">
            <DialogClose>Cancel</DialogClose>
            <Button variant="primary" :disabled="!parsed?.list.length" @click="importDiscounts">Import {{ parsed?.list.length ? count(parsed.list.length) : "" }}</Button>
          </div>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
</template>
