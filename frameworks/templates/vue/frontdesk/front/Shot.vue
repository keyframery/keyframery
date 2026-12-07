<script setup lang="ts">
/* These illustrations are inert. The figure caption describes the preview to assistive technology. */
defineProps<{ caption: string }>()
</script>

<template>
  <figure class="relative m-0 min-w-0">
    <figcaption class="sr-only">{{ caption }}</figcaption>
    <div inert aria-hidden="true" class="select-none"><slot /></div>
  </figure>
</template>
