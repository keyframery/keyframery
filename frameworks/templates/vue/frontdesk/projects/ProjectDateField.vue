<script setup lang="ts">
import FrontdeskDatePicker from "../kit/FrontdeskDatePicker.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; value: string | null }>()
const emit = defineEmits<{ "update:value": [value: string | null] }>()
</script>

<template>
  <FrontdeskDatePicker :label="label" :value="value" @change="(next) => emit('update:value', next)" />
</template>
