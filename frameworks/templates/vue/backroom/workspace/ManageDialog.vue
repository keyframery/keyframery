<script setup lang="ts">
import { ref, watch } from "vue"
import { Check } from "@lucide/vue"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import type { App } from "../extras"
import { icon } from "../kit"
import { useStore } from "../store"
import { PERMISSIONS } from "./permissions"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ app: App | null }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const confirming = ref(false)
watch(() => props.app, () => { confirming.value = false })

function disconnect() {
  if (props.app) actions.disconnectApp(props.app.id)
  emit("close")
}
</script>

<template>
  <Dialog :open="!!app && !confirming" @open-change="(open) => !open && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <div class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>{{ app?.name }}</DialogTitle>
          <DialogDescription>Connected to {{ app?.account }}.</DialogDescription>
        </DialogHeader>
        <ul class="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
          <template v-if="app">
            <li v-for="p in PERMISSIONS[app.category]" :key="p" class="flex items-start gap-2">
              <Check v-bind="icon" class="mt-0.5 shrink-0 text-foreground" />
              {{ p }}
            </li>
          </template>
        </ul>
        <DialogFooter class="sm:justify-between">
          <Button variant="destructive" @click="confirming = true">Disconnect</Button>
          <DialogClose>Done</DialogClose>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
  <AlertDialog :open="!!app && confirming" @open-change="(open) => { if (!open) confirming = false }">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Disconnect {{ app?.name }}?</AlertDialogTitle>
        <AlertDialogDescription>{{ app?.category === "Payments" ? "Customers can't pay this way until you connect it again." : "It stops at once. Nothing already copied is deleted." }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>Keep it</AlertDialogClose>
        <AlertDialogClose
          variant="destructive"
          :data-agent-confirm="`Disconnects ${app?.name}`"
          @click="disconnect"
        >Disconnect</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
