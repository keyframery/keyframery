<script setup lang="ts">
/** A thin line across the top that runs on every navigation. */
import { useRouter } from "../router"

defineOptions({ inheritAttrs: false })
const router = useRouter()
</script>

<template>
  <div
    v-if="router.visits"
    :key="router.visits"
    aria-hidden="true"
    class="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-[var(--chart-1)] opacity-0 animate-[fd-progress_calc(620ms*var(--kf-speed,1))_var(--ease-house)_forwards] rtl:origin-right motion-reduce:hidden"
  />
</template>

<style>
@keyframes fd-progress { 0% { scale: 0 1; opacity: 1 } 70% { scale: .92 1; opacity: 1 } 100% { scale: 1 1; opacity: 0 } }
</style>
