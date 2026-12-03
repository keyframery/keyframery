<script setup lang="ts">
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/keyframery/password-input"

import { LabelledField } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; value: string; autocomplete: string; error?: string; autoFocusOnArrival?: boolean }>()
const emit = defineEmits<{ change: [value: string] }>()
</script>

<template>
  <LabelledField :label="label" :error="error">
    <PasswordInput :auto-complete="autocomplete" :value="value" :data-page-autofocus="autoFocusOnArrival ? '' : undefined" @value-change="emit('change', $event)">
      <PasswordInputControl :aria-label="label" />
      <PasswordInputToggle :aria-label="`Show ${label.toLowerCase()}`" />
    </PasswordInput>
  </LabelledField>
</template>
