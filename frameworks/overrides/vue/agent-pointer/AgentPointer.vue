<script lang="ts">
import type { PartProps, SpeedProps } from "@/lib/keyframery"
import type { AgentPointerController } from "@/components/keyframery/core/agent-pointer-core"
import type { AgentPointerRoot as AgentPointerRootPart } from "./parts"

export type AgentPointerProps = Omit<PartProps<typeof AgentPointerRootPart>, "pointerController"> & SpeedProps & {
  controller: AgentPointerController
}
</script>

<script setup lang="ts">
import { computed, useAttrs, type StyleValue } from "vue"

import { Approval } from "@/components/keyframery/approval"
import { useSpeed, useSpeedStyle } from "@/lib/keyframery"
import { cn } from "@/lib/utils"
import {
  AgentPointerRoot, AgentPointerStatus, AgentPointerAnnouncement, AgentPointerOverlay, AgentPointerCursor, AgentPointerHighlight,
  AgentPointerPanel, AgentPointerPreview, AgentPointerTakeOver, agentPointerMotion as motion,
} from "./parts"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  controller: AgentPointerController
  label?: string
  speed?: SpeedProps["speed"]
} & /* @vue-ignore */ AgentPointerProps>(), { label: "Claude" })
const attrs = useAttrs()
const forwarded = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
const inheritedSpeed = useSpeedStyle()
const localSpeed = useSpeed(() => props.speed)
const takeOver = "inline-flex h-8 shrink-0 items-center rounded-[9px] border border-border bg-background px-2.5 text-[12px] font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-50"
const approvalTakeOver = "inline-flex h-8 shrink-0 items-center rounded-md px-2.5 text-[12px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
const approvalCard = "pointer-events-auto w-full max-w-[344px] [&_[data-slot=approval-title]]:whitespace-normal [&_[data-slot=approval-title]]:[overflow-wrap:anywhere]"
const statusText = "min-w-0 wrap-anywhere text-[12px] leading-snug text-muted-foreground"
const modalStatus = "mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-border pt-2"

</script>

<template>
  <AgentPointerRoot
    v-bind="forwarded"
    :pointer-controller="controller"
    :label="label"
    :class="cn('flex min-w-0 items-center gap-2', attrs.class as string)"
    :style="[inheritedSpeed, localSpeed, attrs.style as StyleValue]"
  >
    <template #default="{ state }">
      <div :class="cn('flex min-w-0 flex-col gap-2', state.layer && 'invisible')">
        <div class="flex min-w-0 items-center gap-2">
          <AgentPointerStatus :class="statusText">
            <template #default="status">{{ status.state.message }}</template>
          </AgentPointerStatus>
          <AgentPointerTakeOver v-if="!state.layer && !state.request && (state.canTakeOver || state.held)" :class="takeOver">
            <template #default="control">{{ control.state.text }}</template>
          </AgentPointerTakeOver>
        </div>
        <Teleport v-if="state.request && !state.panel" :to="state.layer ?? 'body'" :disabled="!state.layer">
          <AgentPointerPanel :class="state.layer ? 'mt-3' : undefined" :style="[inheritedSpeed, localSpeed, attrs.style as StyleValue]">
            <Approval :key="state.request.id" :request="state.request" auto-focus="deny" :class="approvalCard">
              <template v-if="state.canTakeOver" #leadingAction>
                <AgentPointerTakeOver :class="approvalTakeOver">Take over</AgentPointerTakeOver>
              </template>
            </Approval>
          </AgentPointerPanel>
        </Teleport>
      </div>
      <Teleport :to="state.layer ?? 'body'" :disabled="!state.layer">
        <AgentPointerAnnouncement :key="state.layer ? 'modal' : 'page'" class="sr-only" />
        <AgentPointerPanel v-if="state.layer && !state.request && (state.canTakeOver || state.held)" :class="modalStatus" :style="[inheritedSpeed, localSpeed, attrs.style as StyleValue]">
          <AgentPointerStatus :class="statusText">
            <template #default="status">{{ status.state.message }}</template>
          </AgentPointerStatus>
          <AgentPointerTakeOver :class="takeOver">
            <template #default="control">{{ control.state.text }}</template>
          </AgentPointerTakeOver>
        </AgentPointerPanel>
      </Teleport>
      <Teleport
        v-if="state.active && state.frame"
        :key="state.layer ? 'modal' : 'page'"
        :to="state.layer ?? 'body'"
        :disabled="!state.layer"
      >
        <AgentPointerOverlay :class="motion.overlay" :style="[inheritedSpeed, localSpeed, attrs.style as StyleValue]">
          <template v-if="state.frame">
            <AgentPointerHighlight :class="cn(motion.ring, 'rounded-[9px] outline-solid outline-[length:var(--agent-pointer-ring,2px)] outline-[color:var(--agent-pointer-accent,var(--primary))]')" />
            <AgentPointerCursor :class="motion.cursor">
              <template #default="cursor">
                <span :class="cn(motion.ripple, 'size-8 rounded-full border-2 border-[color:var(--agent-pointer-accent,var(--primary))]')" />
                <svg viewBox="0 0 24 24" class="block size-[var(--agent-pointer-size,25px)] overflow-visible drop-shadow-sm" fill="var(--agent-pointer-accent,var(--primary))" stroke="var(--background)" stroke-width="1.35" focusable="false">
                  <path d="M3 2.5 20 10l-7.6 2.2-3.8 7.3L3 2.5Z" stroke-linejoin="round" />
                </svg>
                <span class="absolute start-5 top-[15px] max-w-[min(12rem,50vw)] truncate rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-accent,var(--primary))] px-2 py-1 text-[length:var(--agent-pointer-font,12px)] leading-none font-semibold text-[color:var(--agent-pointer-ink,var(--primary-foreground))] shadow-sm group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{{ cursor.state.label }}</span>
              </template>
            </AgentPointerCursor>
            <AgentPointerPreview v-if="state.preview && state.previewAt" :class="cn(motion.preview, 'rounded-[var(--agent-pointer-radius,6px)] bg-[var(--agent-pointer-preview,var(--popover))] px-2 py-1 text-[12px] text-[color:var(--agent-pointer-preview-ink,var(--popover-foreground))] shadow-md ring-1 ring-border')">
              <template #default="value"><span :class="motion.reveal">{{ value.state.preview }}</span></template>
            </AgentPointerPreview>
          </template>
          <AgentPointerPanel v-if="state.request && state.panel" :class="motion.panel">
            <Approval :key="state.request.id" :request="state.request" auto-focus="deny" :class="approvalCard">
              <template v-if="state.canTakeOver" #leadingAction>
                <AgentPointerTakeOver :class="approvalTakeOver">Take over</AgentPointerTakeOver>
              </template>
            </Approval>
          </AgentPointerPanel>
        </AgentPointerOverlay>
      </Teleport>
    </template>
  </AgentPointerRoot>
</template>

<style>
@starting-style{[data-slot=agent-pointer-cursor]{translate:var(--kf-pointer-start-x) var(--kf-pointer-start-y)}}
@keyframes kf-pointer-press{0%{scale:0.55;opacity:0.88}100%{scale:calc(1.3 + 0.75*var(--kf-flourish,1));opacity:0}}
@keyframes kf-pointer-change{0%{opacity:0.45}30%{opacity:1}100%{opacity:0.65}}
@keyframes kf-pointer-type{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
</style>
