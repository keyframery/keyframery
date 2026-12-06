<script setup lang="ts">
defineProps<{ label: string; wide?: boolean }>()
</script>

<template>
  <div :class='wide ? "min-w-0 sm:col-span-2" : "min-w-0"'>
      <dt class="text-muted-foreground">{{ label }}</dt>
      <dd class="mt-0.5 font-medium whitespace-pre-wrap wrap-anywhere" dir="auto"><slot /></dd>
    </div>
</template>
