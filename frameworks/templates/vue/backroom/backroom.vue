<script setup lang="ts">
/* Backroom mounts at one catch-all route. Give SSR hosts the address inside basePath,
   including the query, as initialPath to render the same first page on server and client. */
import { onBeforeMount, onBeforeUnmount } from "vue"
import { startAgent, stopAgent } from "./agent"
import BackroomApp from "./BackroomApp.vue"
import { provideRouter } from "./router"
import { routes } from "./routes"
import { provideStore } from "./store"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ basePath?: string; initialPath?: string }>(), { basePath: "/admin" })
provideStore()
provideRouter(() => props.basePath, routes, props.initialPath)
onBeforeMount(startAgent)
onBeforeUnmount(stopAgent)
</script>

<template>
  <BackroomApp />
</template>

<style>
@layer base {
  :where(body:has([data-backroom])) {
    font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif);
  }
}
</style>
