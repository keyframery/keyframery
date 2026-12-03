<script setup lang="ts">
/* The back button, printer and PDF download live outside the printable A4 sheets. */
import { ArrowLeft, Download, Printer } from "@lucide/vue"
import { mergeProps, onMounted, onUnmounted, ref, useTemplateRef } from "vue"

import { Button } from "@/components/keyframery/button"

import { icon } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  title: string
  back: { to: string; label: string }
  onDownload: () => Promise<void>
}>()
defineSlots<{ default: () => unknown; switcher?: () => unknown }>()

const router = useRouter()
const { toaster } = useStore()
const paper = useTemplateRef<HTMLElement>("paper")
const zoom = ref(1)
const busy = ref(false)
let observer: ResizeObserver | undefined

onMounted(() => {
  if (!paper.value) return
  observer = new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width
    zoom.value = width < 640 ? 1 : Math.min(1, width / 794)
  })
  observer.observe(paper.value)
})
onUnmounted(() => observer?.disconnect())

async function download() {
  busy.value = true
  try {
    await props.onDownload()
  } catch {
    toaster.error("Couldn't make the PDF", { description: "Try Print, then Save as PDF." })
  } finally {
    busy.value = false
  }
}

function print() {
  window.print()
}

const printCss = `@page { size: A4; margin: 0 }
@media print {
  html, body { background: #fff !important; }
  body *:not(:has([data-print-root])):not([data-print-root]):not([data-print-root] *) { display: none !important; }
  [data-print-root] [data-print-hide] { display: none !important; }
  [data-print-root], [data-backroom] { background: #fff !important; min-height: 0 !important; padding: 0 !important; }
}`
</script>

<template>
  <div data-print-root="" class="min-h-svh bg-muted/40 print:bg-white">
    <component :is="'style'">{{ printCss }}</component>
    <header data-print-hide="" class="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-md">
      <div class="mx-auto flex h-14 max-w-[880px] items-center gap-3 px-4 sm:px-6">
        <Button variant="ghost" size="icon" :aria-label="back.label" class="shrink-0 rtl:-scale-x-100">
          <template #render="{ props: elementProps, children }">
            <a v-bind="mergeProps(elementProps, linkProps(router, back.to))">
              <component :is="children" />
            </a>
          </template>
          <ArrowLeft v-bind="icon" />
        </Button>
        <h1 data-page-heading tabindex="-1" class="min-w-0 flex-1 truncate text-[14px] font-semibold outline-none">
          {{ title }}
        </h1>
        <slot name="switcher" />
        <Button aria-label="Download as PDF" :disabled="busy" @click="download">
          <Download v-bind="icon" />
          <span class="max-sm:sr-only">Download</span>
        </Button>
        <Button variant="primary" aria-label="Print" @click="print">
          <Printer v-bind="icon" />
          <span class="max-sm:sr-only">Print</span>
        </Button>
      </div>
    </header>
    <main ref="paper" class="mx-auto flex max-w-[880px] flex-col items-center gap-6 px-3 py-6 sm:px-6 sm:py-10 print:block print:max-w-none print:p-0">
      <div class="flex w-full flex-col items-center gap-6 print:block" :style="{ zoom }">
        <slot />
      </div>
    </main>
  </div>
</template>
