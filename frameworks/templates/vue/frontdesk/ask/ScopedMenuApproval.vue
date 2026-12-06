<script setup lang="ts">
import { onMounted, ref, watch } from "vue"

import { AgentPointerPanel } from "@/components/keyframery/agent-pointer/parts"
import type { ApprovalRequest } from "@/components/keyframery/approval"

import { placeAsk } from "../ask-placement"
import type { PointerState } from "../ask-pointer"
import AskDecision from "./AskDecision.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ scope: HTMLElement; request: ApprovalRequest; frame: PointerState["frame"]; rtl: boolean }>()
const panel = ref<{ $el?: HTMLElement } | null>(null)

onMounted(() => {
  watch(() => [props.scope, props.request, props.frame, props.rtl, panel.value] as const, ([scope, request, frame, rtl], _, onCleanup) => {
    const sheet = panel.value?.$el
    if (!(sheet instanceof HTMLElement)) return
    const viewport = window.visualViewport
    const place = () => {
      const marked = [...scope.querySelectorAll("[data-agent-confirm]")].find(
        (element) => element.getAttribute("data-agent-confirm") === request.step.confirm,
      )
      const fit = placeAsk({
        left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0,
        width: viewport?.width ?? window.innerWidth, height: viewport?.height ?? window.innerHeight,
      }, marked?.getBoundingClientRect() ?? frame, rtl, {
        width: 344, height: sheet.scrollHeight, minWidth: 260, minHeight: 94,
      })
      sheet.style.visibility = fit ? "visible" : "hidden"
      if (!fit) return
      sheet.style.left = `${fit.left}px`
      sheet.style.top = `${fit.top}px`
      sheet.style.width = `${fit.width}px`
      sheet.style.maxHeight = `${fit.height}px`
    }
    place()
    const sizes = new ResizeObserver(place)
    sizes.observe(sheet)
    viewport?.addEventListener("resize", place)
    window.addEventListener("resize", place)
    onCleanup(() => {
      sizes.disconnect()
      viewport?.removeEventListener("resize", place)
      window.removeEventListener("resize", place)
    })
  }, { immediate: true, flush: "post" })
})
</script>

<template>
  <AgentPointerPanel
    ref="panel"
    data-ask-compact=""
    class="pointer-events-auto fixed w-[min(344px,calc(100vw-24px))] overflow-y-auto rounded-[10px]"
  >
    <AskDecision :key="props.request.id" :request="props.request" />
  </AgentPointerPanel>
</template>
