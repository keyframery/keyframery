<script setup lang="ts">
/* Mount on one catch-all route and pass the base and the address inside the admin.
   The History API then owns every Frontdesk address under that base. Give SSR hosts the address
   inside basePath, including the query, as initialPath to render the same first page on server and client. */
import { onBeforeMount, onBeforeUnmount } from "vue"

import { startAgent, stopAgent } from "./agent"
import FrontdeskApp from "./FrontdeskApp.vue"
import { provideRouter, type RouteDef } from "./router"
import { routes } from "./routes"
import { can, provideStore } from "./store"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ basePath?: string; initialPath?: string; askEndpoint?: string | null; siteUrl?: string }>(), {
  basePath: "/admin",
  askEndpoint: "/api/ask",
})
const { state } = provideStore()
provideRouter({
  basePath: () => props.basePath,
  routes,
  initialPath: props.initialPath,
  allowRoute: (route: RouteDef) => !route.permission || can(state, route.permission),
})
onBeforeMount(startAgent)
onBeforeUnmount(stopAgent)
</script>

<template>
  <FrontdeskApp :ask-endpoint="askEndpoint" :site-url="siteUrl" />
</template>
