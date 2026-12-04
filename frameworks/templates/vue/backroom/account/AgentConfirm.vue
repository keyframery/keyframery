<script setup lang="ts">
import { Bot } from "@lucide/vue"
import { onMounted, onScopeDispose, shallowRef } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import { currentAsk, subscribeAsk } from "../agent"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
const ask = shallowRef<ReturnType<typeof currentAsk>>(null)
const shown = shallowRef(ask.value)
let stop: (() => void) | undefined
onMounted(() => {
  const update = () => {
    ask.value = currentAsk()
    if (ask.value) shown.value = ask.value
  }
  stop = subscribeAsk(update)
  update()
})
onScopeDispose(() => stop?.())
</script>

<template>
  <AlertDialog :open="!!ask" @open-change="(next: boolean) => { if (!next) ask?.resolve(false) }">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia><Bot v-bind="icon" /></AlertDialogMedia>
        <AlertDialogTitle>Allow the assistant to do this?</AlertDialogTitle>
        <AlertDialogDescription>{{ shown?.text }}. It asked to do this for you; nothing happens unless you allow it.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose @click="ask?.resolve(false)">Don't allow</AlertDialogClose>
        <AlertDialogClose variant="destructive" @click="ask?.resolve(true)">Allow</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
