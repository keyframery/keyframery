<script setup lang="ts">
/* #/<slug>/<example> renders src/examples/<slug>/<example>.vue (the bench's conversions of
   src/examples, synced by scripts/frameworks/sync-test.mjs) alone, like the React bench at the same
   hash. #/<slug> renders every example of that component; no hash lists them. */
import { computed, onBeforeUnmount, ref, shallowRef, watchEffect, type Component, type CSSProperties } from "vue"
import type { Fixture } from "./examples/kanban/recipe/fixtures"

const params = new URLSearchParams(location.search)
const kanbanFixture = params.get("fixture")
const kanbanExamples: Record<Fixture, string> = {
  release: "01-release-board",
  triage: "02-triage-and-capacity",
  save: "03-controlled-save",
  details: "04-card-details",
  large: "05-large-board",
  fulfilment: "06-agent-fulfilment",
}
const fixture = kanbanFixture && Object.hasOwn(kanbanExamples, kanbanFixture) ? kanbanFixture as Fixture : "release"
const controls = new Map((params.get("controls") ?? "").split(",").map(pair => {
  const split = pair.indexOf(":")
  return [pair.slice(0, split), pair.slice(split + 1)]
}))
function numberControl(name: string) {
  const raw = controls.get(name)
  if (raw === undefined || !raw.trim()) return undefined
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}
const style: CSSProperties = {}
for (const [name, variable, standard] of [["columnWidth", "--kanban-column-width", 288], ["columnGap", "--kanban-gap", 12], ["radius", "--kanban-radius", 14]] as const) {
  const value = numberControl(name)
  if (value !== undefined && value !== standard) style[variable] = `${value}px`
}
for (const [name, variable] of [["placeholder", "--kanban-placeholder"], ["columnFace", "--kanban-column-face"],
  ["cardFace", "--kanban-card-face"], ["cardInk", "--kanban-card-ink"], ["dropAccent", "--kanban-drop-accent"], ["limitInk", "--kanban-limit-ink"]] as const) {
  const value = controls.get(name)
  if (value) style[variable] = value
}
if (controls.get("cardChrome") === "always") style["--kanban-chrome-rest"] = 1
const kanbanProps = {
  fixture, controlsStyle: style, autoplay: true,
  density: controls.get("density") === "compact" ? "compact" : "comfortable",
  counts: controls.get("counts") !== "false",
  metadata: controls.get("metadata") !== "false",
  covers: controls.get("covers") === "true",
  allowCardDrag: controls.get("allowCardDrag") !== "false",
  allowColumnDrag: controls.get("allowColumnDrag") !== "false",
  selectable: controls.get("selectable") !== "false",
  readOnly: controls.get("readOnly") === "true",
  wipMode: controls.get("wipMode") === "warn" ? "warn" : "hard",
  progressLimit: numberControl("progressLimit") === 3 ? undefined : numberControl("progressLimit"),
}
const modules = import.meta.glob<{ default: Component }>("./examples/*/*.vue")
modules["./examples/rich-text-editor-proof/usage.vue"] = () => import("./RichTextEditorProof.vue")
const index: Record<string, string[]> = {}
for (const k of Object.keys(modules)) {
  const m = k.match(/examples\/([^/]+)\/([^/]+)\.vue$/)
  if (m) (index[m[1]] ??= []).push(m[2])
}
for (const list of Object.values(index)) list.sort((a, b) => (a === "usage" ? -1 : b === "usage" ? 1 : a.localeCompare(b)))

const hash = ref(location.hash.replace(/^#\/?/, ""))
const onHash = () => (hash.value = location.hash.replace(/^#\/?/, ""))
window.addEventListener("hashchange", onHash)
onBeforeUnmount(() => window.removeEventListener("hashchange", onHash))

const shown = shallowRef<{ id: string; C: Component }[]>([])
watchEffect(async () => {
  const id = hash.value
  if (id === "kanban" || id.startsWith("kanban/")) {
    if (params.get("theme") === "dark") document.documentElement.classList.add("dark")
    if (params.get("dir") === "rtl") document.documentElement.dir = "rtl"
    document.documentElement.dataset.motion = params.get("motion") ?? "subtle"
  }
  if (id === "kanban") {
    const { default: C } = await import("./examples/kanban/recipe/Board.vue")
    shown.value = [{ id: `kanban/${kanbanExamples[fixture]}`, C }]
  } else {
    const ids = id.includes("/") ? [id] : (index[id] ?? []).map(e => `${id}/${e}`)
    shown.value = await Promise.all(ids.filter(i => modules[`./examples/${i}.vue`]).map(async i => ({ id: i, C: (await modules[`./examples/${i}.vue`]()).default })))
  }
  requestAnimationFrame(() => document.documentElement.setAttribute("data-bench-ready", "ok"))
})
const listed = computed(() => !hash.value)
const schedule = computed(() => shown.value[0]?.id.startsWith("event-calendar/"))
</script>

<template>
  <component v-if="shown[0]?.id === 'rich-text-editor-proof/usage'" :is="shown[0].C" />
  <!-- One example: the React bench's exact stage (frameworks/bench/react/src/main.tsx), so sizes compare. -->
  <main v-else-if="!listed && shown.length === 1" data-bench-stage class="flex min-h-screen justify-center bg-background text-foreground" :class="schedule ? 'px-4 py-8' : hash === 'kanban' ? 'px-4 py-16' : 'px-10 py-16'">
    <div :data-bench-example="shown[0].id" class="flex justify-center" :class="schedule ? 'w-full max-w-[1200px]' : hash === 'kanban' ? 'w-full min-w-0 max-w-[1034px]' : 'w-[640px]'">
      <component :is="shown[0].C" v-bind="hash === 'kanban' ? kanbanProps : {}" />
    </div>
  </main>
  <main v-else-if="!listed" data-bench-stage class="flex min-h-screen flex-col items-center gap-16 bg-background px-10 py-16 text-foreground">
    <div v-for="e in shown" :key="e.id" :data-bench-example="e.id" class="flex w-[640px] justify-center">
      <component :is="e.C" />
    </div>
  </main>
  <main v-else class="mx-auto max-w-[900px] p-10 text-[13px]">
    <p v-for="(list, slug) in index" :key="slug">
      <a class="font-semibold underline" :href="`#/${slug}`">{{ slug }}</a>
      <a v-for="e in list" :key="e" class="ml-2 underline" :href="`#/${slug}/${e}`">{{ e }}</a>
    </p>
  </main>
</template>
