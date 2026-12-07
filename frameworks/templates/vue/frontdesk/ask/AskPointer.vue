<script setup lang="ts">
/** One mounted pointer follows Frontdesk across shell and bare routes. */
import { AgentPointerRoot } from "@/components/keyframery/agent-pointer/parts"

import { pointer } from "../agent"
import { useT } from "../i18n"
import { useStore } from "../store"
import PointerPresentation from "./PointerPresentation.vue"

defineOptions({ inheritAttrs: false })
const { state } = useStore()
const t = useT()
</script>

<template>
  <AgentPointerRoot :dir="state.appearance.dir" :pointer-controller="pointer" :label="t('Ask Larkspur')" class="pointer-events-none fixed end-3 bottom-3 z-[71]">
    <template #default="{ state: pointerState }">
      <PointerPresentation :state="pointerState" />
    </template>
  </AgentPointerRoot>
</template>

<style>
@starting-style{[data-slot=agent-pointer-cursor]{translate:var(--kf-pointer-start-x) var(--kf-pointer-start-y)}}
@keyframes kf-pointer-press{0%{scale:0.55;opacity:0.88}100%{scale:calc(1.3 + 0.75*var(--kf-flourish,1));opacity:0}}
@keyframes kf-pointer-change{0%{opacity:0.45}30%{opacity:1}100%{opacity:0.65}}
@keyframes kf-pointer-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
</style>
