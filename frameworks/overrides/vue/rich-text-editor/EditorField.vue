<script setup lang="ts">
import { Input, type InputProps } from "@/components/keyframery/input"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string } & /* @vue-ignore */ Omit<InputProps, "label">>()
</script>

<template>
  <label class="kf-editor-field"><span>{{ label }}</span><Input v-bind="$attrs" /></label>
</template>
