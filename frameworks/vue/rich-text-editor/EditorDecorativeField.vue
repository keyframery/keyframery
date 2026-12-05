<script setup lang="ts">
import { useId } from "vue"
import { Checkbox } from "@/components/keyframery/checkbox"

defineProps<{ label: string; defaultChecked?: boolean }>()
const id = useId()
</script>

<template>
  <div class="kf-editor-checkbox">
    <Checkbox :id="id" name="decorative" :default-checked="defaultChecked" />
    <label :for="id">{{ label }}</label>
  </div>
</template>
