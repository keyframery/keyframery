<script setup lang="ts">
import { MousePointer2 } from "@lucide/vue"
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from "vue"

import {
  AgentPointerAnnouncement, AgentPointerCursor, AgentPointerHighlight, AgentPointerOverlay, AgentPointerPanel, agentPointerMotion,
} from "@/components/keyframery/agent-pointer/parts"
import { cn } from "@/lib/utils"

import { useAsk } from "../ask"
import { setAskPointerView, type PointerState } from "../ask-pointer"
import { useT } from "../i18n"
import { useStore } from "../store"
import AskDecision from "./AskDecision.vue"
import AskRunControls from "./AskRunControls.vue"
import ScopedMenuApproval from "./ScopedMenuApproval.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ state: PointerState }>()
const t = useT()
const ask = useAsk()
const { state: store } = useStore()
const rtl = computed(() => store.appearance.dir === "rtl")
const controls = computed(() => !!props.state.request || ask.working || (props.state.active && props.state.phase !== "done") || props.state.held)

function visible(element: HTMLElement) {
  return !!element.getClientRects().length && !element.closest('[hidden],[inert],[aria-hidden="true"]')
}

/* beta.24 also renders aria-modal divs and pointer-modal menus, outside the native modal lookup. */
const scope = shallowRef<HTMLElement | null>(null)
let stopScope: (() => void) | undefined
onMounted(() => {
  stopScope = watch(() => [controls.value, props.state.request, props.state.layer] as const, ([active, request, nativeLayer], _, onCleanup) => {
    if (!active) { scope.value = null; return }
    const refresh = () => {
      const menu = request?.step.confirm === undefined ? undefined : [...document.querySelectorAll<HTMLElement>("[data-agent-confirm]")].find(
        (element) => element.getAttribute("data-agent-confirm") === request.step.confirm &&
          element.closest('[role="menu"]') && visible(element),
      )?.closest<HTMLElement>('[role="menu"]')
      const modal = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]')]
        .filter((element) => !element.hasAttribute("data-ask-panel") && visible(element)).at(-1)
      scope.value = menu ?? (nativeLayer instanceof HTMLElement ? nativeLayer : null) ?? modal ?? null
    }
    refresh()
    const observer = new MutationObserver((records) => {
      if (records.some(({ target }) => target instanceof Element && !target.closest("[data-agent-pointer-chrome]"))) refresh()
    })
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-open", "aria-modal", "aria-hidden", "hidden", "inert"] })
    onCleanup(() => observer.disconnect())
  }, { immediate: true, flush: "post" })
})
onBeforeUnmount(() => stopScope?.())

const menu = computed(() => scope.value?.getAttribute("role") === "menu")
watch(() => [props.state.request, props.state.message, props.state.frame, scope.value] as const, ([request, message, frame, current]) => {
  setAskPointerView({ request, message, frame, scope: current })
}, { immediate: true, flush: "sync" })

const showOverlay = computed(() => !!(props.state.active && props.state.frame || menu.value && props.state.request))
</script>

<template>
  <Teleport v-if="scope" :to="scope">
    <AgentPointerAnnouncement class="sr-only" />
    <AgentPointerPanel v-if="controls && !menu" class="mt-3" data-ask-working="">
      <AskDecision v-if="props.state.request" :key="props.state.request.id" :request="props.state.request" />
      <div v-else class="pointer-events-auto flex min-w-0 items-center justify-between gap-2 text-[12px] text-muted-foreground">
        <p class="min-w-0 wrap-anywhere">{{ props.state.message || t("Working…") }}</p>
        <AskRunControls include-stop :held="props.state.held" />
      </div>
    </AgentPointerPanel>
    <AgentPointerOverlay v-if="showOverlay" :class="agentPointerMotion.overlay">
      <template v-if="props.state.frame">
        <AgentPointerHighlight :class="cn(agentPointerMotion.ring, 'rounded-lg outline-2 outline-primary')" />
        <AgentPointerCursor :class="agentPointerMotion.cursor">
          <MousePointer2 :size="23" fill="var(--primary)" stroke="var(--background)" :stroke-width="1.4" class="drop-shadow-sm" />
          <span class="absolute start-5 top-[15px] whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[11px] leading-none font-semibold text-primary-foreground group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{{ t("Ask") }}</span>
        </AgentPointerCursor>
      </template>
      <ScopedMenuApproval v-if="menu && scope && props.state.request" :scope="scope" :request="props.state.request" :frame="props.state.frame" :rtl="rtl" />
    </AgentPointerOverlay>
  </Teleport>
  <template v-else>
    <AgentPointerAnnouncement class="sr-only" />
    <AgentPointerOverlay v-if="showOverlay" :class="agentPointerMotion.overlay">
      <template v-if="props.state.frame">
        <AgentPointerHighlight :class="cn(agentPointerMotion.ring, 'rounded-lg outline-2 outline-primary')" />
        <AgentPointerCursor :class="agentPointerMotion.cursor">
          <MousePointer2 :size="23" fill="var(--primary)" stroke="var(--background)" :stroke-width="1.4" class="drop-shadow-sm" />
          <span class="absolute start-5 top-[15px] whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[11px] leading-none font-semibold text-primary-foreground group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{{ t("Ask") }}</span>
        </AgentPointerCursor>
      </template>
    </AgentPointerOverlay>
    <AgentPointerPanel
      v-if="!ask.open && !ask.working && !!props.state.request"
      class="pointer-events-auto fixed end-3 bottom-3 z-[71] w-[min(344px,calc(100vw-24px))] rounded-[10px] border border-border bg-popover shadow-sm"
    >
      <AskDecision :key="props.state.request.id" :request="props.state.request" />
    </AgentPointerPanel>
  </template>
</template>
