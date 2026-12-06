<script setup lang="ts">
/** The bottom-corner Ask launcher and panel. It moves out of the pointer's way while a task runs. */
import { MessageSquare, X } from "@lucide/vue"
import { useShortcut } from "@ui-sdk/vue/shortcuts"
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Spinner } from "@/components/keyframery/spinner"
import { cn } from "@/lib/utils"

import { useAsk } from "../ask"
import { placeAsk } from "../ask-placement"
import { useAskPointer } from "../ask-pointer"
import { useT } from "../i18n"
import { useStore } from "../store"
import AskDecision from "./AskDecision.vue"
import AskRunControls from "./AskRunControls.vue"
import AskThread from "./AskThread.vue"

defineOptions({ inheritAttrs: false })
const panelId = "frontdesk-ask-panel"
const launcherSize = 44
const panelGap = 8

const ask = useAsk()
const pointer = useAskPointer()
const t = useT()
const { state } = useStore()
const rtl = computed(() => state.appearance.dir === "rtl")
const viewport = ref({ left: 0, top: 0, width: 0, height: 0 })
const draft = ref("")
const root = ref<HTMLDivElement | null>(null)

const measure = () => {
  const view = window.visualViewport
  const next = { left: view?.offsetLeft ?? 0, top: view?.offsetTop ?? 0, width: view?.width ?? window.innerWidth, height: view?.height ?? window.innerHeight }
  const now = viewport.value
  if (now.left !== next.left || now.top !== next.top || now.width !== next.width || now.height !== next.height) viewport.value = next
}
onMounted(() => {
  measure()
  window.visualViewport?.addEventListener("resize", measure)
  window.visualViewport?.addEventListener("scroll", measure)
  window.addEventListener("resize", measure)
})
onBeforeUnmount(() => {
  window.visualViewport?.removeEventListener("resize", measure)
  window.visualViewport?.removeEventListener("scroll", measure)
  window.removeEventListener("resize", measure)
})

watch(() => ask.draftSuggestion, (suggestion) => { if (suggestion) draft.value = suggestion }, { immediate: true })

function close() {
  ask.close()
  root.value?.querySelector<HTMLElement>("[data-ask-trigger]")?.focus({ preventScroll: true })
}

useShortcut(() => ask.enabled ? "mod+j" : null, () => ask.show(), { description: "Ask Larkspur" })
useShortcut(() => ask.open && !ask.undoWarning && !pointer.value.scope && !pointer.value.request ? "escape" : null, close, { allowInInput: true })

const decision = computed(() => !!pointer.value.request && !pointer.value.scope)
const frame = computed(() => ask.working || decision.value ? pointer.value.frame : null)
const layout = computed(() => {
  const { width, height } = viewport.value
  const view = viewport.value
  const panelWidth = width <= 640 ? Math.min(390, width - 24) : 366
  const panelHeight = Math.min(ask.turns.length ? 432 : 354, height * 0.7, height - launcherSize - 32)
  const extra = launcherSize + panelGap
  const full = ask.open && placeAsk(view, frame.value, rtl.value, {
    width: panelWidth, height: panelHeight + extra, minWidth: 294, minHeight: 265 + extra,
  })
  const compact = ask.open && !full && placeAsk(view, frame.value, rtl.value, {
    width: panelWidth, height: (decision.value ? 172 : 98) + extra, minWidth: 270, minHeight: (decision.value ? 120 : 94) + extra,
  })
  const launcherWidth = decision.value ? 168 : ask.unread || ask.working ? 132 : 76
  const fit = full || compact || (width > 24 && height > 24 && placeAsk(view, frame.value, rtl.value, {
    width: launcherWidth, height: launcherSize, minWidth: launcherWidth, minHeight: launcherSize,
  }))
  return { full, compact, fit }
})
const status = computed(() => decision.value ? t("Approval needed") : ask.working ? t("Working…") : ask.unread ? t("New reply") : "")
const label = computed(() => status.value ? `${t("Ask Larkspur")}, ${status.value}` : t("Ask Larkspur"))
const showPanel = computed(() => !!(layout.value.full || layout.value.compact))
const stopOnly = computed(() => ask.open && !showPanel.value && ask.working)
const position = computed(() => {
  const { fit } = layout.value
  return fit ? { left: `${fit.left}px`, top: `${fit.top}px`, width: `${fit.width}px`, height: `${fit.height}px` }
    : viewport.value.width ? { visibility: "hidden" as const } : { insetInlineEnd: "12px", bottom: "12px" }
})
const press = () => showPanel.value ? close() : stopOnly.value ? ask.stop() : ask.show()
</script>

<template>
  <template v-if="ask.enabled">
    <div
      ref="root"
      data-agent-hidden=""
      data-fd-ask=""
      :data-ask-positioned="frame ? '' : undefined"
      class="pointer-events-none fixed z-[65] flex flex-col items-end justify-end gap-2"
      :style="position"
    >
      <aside
        v-if="showPanel"
        :id="panelId"
        :aria-label="t('Ask Larkspur')"
        data-ask-panel=""
        :data-ask-compact="layout.compact ? '' : undefined"
        class="pointer-events-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[14px] border border-border bg-popover text-popover-foreground shadow-[0_2px_6px_-2px_rgb(0_0_0/.12),0_16px_40px_-12px_rgb(0_0_0/.26)] dark:shadow-[0_16px_40px_-12px_rgb(0_0_0/.72)]"
      >
        <AskThread v-model:draft="draft" :enter-focus="!decision && !layout.compact" :compact="!!layout.compact">
          <template #current>
            <AskDecision v-if="decision && pointer.request" :key="pointer.request.id" :request="pointer.request" :close-on-escape="false" />
            <div v-else-if="ask.working && !pointer.scope" data-ask-working="" class="flex min-w-0 items-center justify-between gap-2 text-[12px] leading-5 text-muted-foreground">
              <p role="status" class="min-w-0 truncate" :title="pointer.message || t('Working…')">{{ pointer.message || t("Working…") }}</p>
              <AskRunControls :include-stop="!!layout.compact" />
            </div>
          </template>
        </AskThread>
      </aside>
      <Button
        data-ask-trigger=""
        :data-working="ask.working ? '' : undefined"
        :data-unread="ask.unread ? '' : undefined"
        :data-approval="decision ? '' : undefined"
        :aria-label="showPanel ? t('Close Ask') : stopOnly ? t('Stop') : label"
        aria-keyshortcuts="Meta+J Control+J"
        :aria-expanded="showPanel"
        :aria-controls="showPanel ? panelId : undefined"
        type="button"
        :variant="showPanel ? 'default' : 'primary'"
        :class="cn('pointer-events-auto h-11 max-w-full shrink-0 gap-2 rounded-[12px] px-3.5', showPanel && 'w-11 px-0')"
        @click="press"
      >
        <X v-if="showPanel" aria-hidden="true" />
        <Spinner v-else-if="ask.working && !decision" aria-hidden="true" class="size-3.5" />
        <MessageSquare v-else aria-hidden="true" />
        <span v-if="showPanel" class="sr-only">{{ t("Close Ask") }}</span>
        <template v-else>{{ stopOnly ? t("Stop") : status && !ask.unread ? status : t("Ask") }}</template>
        <span v-if="!showPanel && ask.unread" aria-hidden="true" class="size-1.5 rounded-full bg-current" />
      </Button>
      <span role="status" class="sr-only">{{ !showPanel && (decision || ask.unread || ask.working) ? label : "" }}</span>
    </div>
    <AlertDialog v-if="ask.undoWarning" :open="true" @open-change="(open: boolean) => { if (!open) ask.undoWarning?.cancel() }">
      <AlertDialogBackdrop />
      <AlertDialogContent data-agent-hidden="">
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("Undo this task?") }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("This also removes the changes you made since.") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" @click="ask.undoWarning?.confirm()">{{ t("Undo changes") }}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </template>
</template>

<style>
[data-fd-ask]:not([data-ask-positioned]) { translate: 0 calc(-1 * env(safe-area-inset-bottom, 0px)); }
[data-ask-panel] { transform-origin: right bottom; }
[dir="rtl"] [data-ask-panel] { transform-origin: left bottom; }
@media (prefers-reduced-motion: no-preference) {
  [data-fd-ask]:not([data-ask-positioned]) [data-ask-panel] {
    transition: opacity, transform, filter;
    transition-duration: calc(220ms * var(--kf-speed, 1));
    transition-timing-function: var(--ease-house, ease-out);
    @starting-style { opacity: 0; transform: translateY(4px) scale(.96); filter: blur(4px); }
  }
}
</style>
