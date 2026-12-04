<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { Check } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import type { App } from "../extras"
import { LabelledField, icon } from "../kit"
import { useStore } from "../store"
import { PERMISSIONS } from "./permissions"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ app: App | null }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const ASK: Record<App["category"], { label: string; placeholder: string }> = {
  Payments: { label: "Account email", placeholder: "accounts@tidelineprints.com" },
  Messages: { label: "Address or channel", placeholder: "#orders" },
  Files: { label: "Folder", placeholder: "Print masters" },
  Reports: { label: "Where to write", placeholder: "Tideline orders 2026" },
  "Sales channels": { label: "Store address", placeholder: "tideline.myshopify.com" },
}

const ask = computed(() => props.app && ASK[props.app.category])
const value = ref("")
const error = ref<string | null>(null)
const busy = ref(false)

watch(() => props.app, (app) => {
  if (!app) return
  value.value = ""
  error.value = null
  busy.value = false
})

function setValue(next: string) {
  value.value = next
  error.value = null
}

async function submit() {
  const app = props.app
  const account = value.value.trim()
  if (!app || busy.value) return
  if (account.length < 3) {
    error.value = `Enter the ${ASK[app.category].label.toLowerCase()}.`
    return
  }
  busy.value = true
  await new Promise((resolve) => setTimeout(resolve, 700))
  actions.connectApp(app.id, account)
  emit("close")
}
</script>

<template>
  <Dialog v-if="app && ask" open @open-change="(open) => !open && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form @submit.prevent="submit" novalidate class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>Connect {{ app.name }}</DialogTitle>
          <DialogDescription>{{ app.description }}</DialogDescription>
        </DialogHeader>
        <div class="flex flex-col gap-2 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
          <span class="font-medium">{{ app.name }} will be able to</span>
          <ul class="flex flex-col gap-1.5">
            <li v-for="p in PERMISSIONS[app.category]" :key="p" class="flex items-start gap-2 text-muted-foreground">
              <Check v-bind="icon" class="mt-0.5 shrink-0 text-foreground" />
              {{ p }}
            </li>
          </ul>
        </div>
        <LabelledField :label="ask.label" :error="error">
          <Input :value="value" autofocus :placeholder="ask.placeholder" @value-change="setValue" />
        </LabelledField>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit" :disabled="busy">{{ busy ? "Connecting…" : `Connect ${app.name}` }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
