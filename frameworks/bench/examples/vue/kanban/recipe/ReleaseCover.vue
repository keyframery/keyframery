<script setup lang="ts">
import { CircleCheck } from "@lucide/vue"
import Icon from "./Icon.vue"
</script>

<template>
  <div role="img" aria-label="Payment retry preview: your shipping address is saved" class="grid gap-2 bg-muted p-3 text-xs">
    <span class="font-medium">Payment retry</span>
    <span class="flex items-center gap-1.5 text-muted-foreground"><Icon :glyph="CircleCheck" />Shipping address saved</span>
  </div>
</template>
