<script setup lang="ts">
import type { Component } from "vue"
defineProps<{ glyph: Component }>()
</script>

<template>
  <component :is="glyph" aria-hidden="true" :width="16" :height="16" :stroke-width="1.5" />
</template>
