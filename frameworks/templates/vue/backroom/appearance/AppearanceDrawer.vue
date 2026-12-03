<script setup lang="ts">
import { RotateCcw } from "@lucide/vue"
import { computed, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/keyframery/drawer"
import { usePreference } from "@/components/keyframery/motion-style"

import { backroomMotion } from "../appearance"
import { icon } from "../kit"
import { useShellState } from "../shell-state"
import { type Appearance, DEFAULT_APPEARANCE, useStore } from "../store"
import AppearanceSections from "./AppearanceSections.vue"

defineOptions({ inheritAttrs: false })
const { open } = defineProps<{ open: boolean }>()
const emit = defineEmits<{ openChange: [open: boolean] }>()
const { state, actions } = useStore()
const { replayPage } = useShellState()
const motion = usePreference(backroomMotion)
const changed = computed(() => (Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]).some((k) => state.appearance[k] !== DEFAULT_APPEARANCE[k]) || motion.value.value !== "subtle")

/* Closing the drawer after a motion change makes the page play its arrival again. */
let atOpen = { motion: motion.value.value, speed: state.appearance.speed }
watch(() => open, (next) => {
  if (next) atOpen = { motion: motion.value.value, speed: state.appearance.speed }
})
function close(next: boolean) {
  if (!next && (atOpen.motion !== motion.value.value || atOpen.speed !== state.appearance.speed)) replayPage()
  emit("openChange", next)
}
function reset() {
  actions.setAppearance(DEFAULT_APPEARANCE)
  backroomMotion.set("subtle")
}
</script>

<template>
  <Drawer :open="open" side="end" @open-change="close">
    <DrawerBackdrop />
    <DrawerContent aria-label="Appearance" class="[--drawer-width:400px]">
      <DrawerHeader class="flex-row items-start justify-between gap-3 px-6 pt-6">
        <div class="flex flex-col gap-1">
          <DrawerTitle>Appearance</DrawerTitle>
          <DrawerDescription>How Backroom looks and moves on this device.</DrawerDescription>
        </div>
      </DrawerHeader>
      <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
        <AppearanceSections />
      </div>
      <div class="flex items-center justify-between gap-3 border-t border-border px-6 pt-4">
        <p class="text-[12px] text-muted-foreground">{{ changed ? "Some settings differ from the defaults." : "Everything is on its default." }}</p>
        <Button :disabled="!changed" @click="reset">
          <RotateCcw v-bind="icon" />
          Reset all
        </Button>
      </div>
    </DrawerContent>
  </Drawer>
</template>
