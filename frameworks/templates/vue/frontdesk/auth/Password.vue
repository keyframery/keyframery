<script setup lang="ts">
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/keyframery/password-input"

import { useT } from "../i18n"
import { LabelledField } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; value: string; autocomplete: string; error?: string; hint?: string; autoFocusOnArrival?: boolean; disabled?: boolean }>()
defineSlots<{ hint?(): unknown }>()
const emit = defineEmits<{ change: [value: string] }>()
const t = useT()
</script>

<template>
  <LabelledField :label="label" :error="error" :hint="hint">
    <template v-if="$slots.hint" #hint><slot name="hint" /></template>
    <PasswordInput :disabled="disabled" :auto-complete="autocomplete" dir="ltr" :value="value" :data-page-autofocus="autoFocusOnArrival ? '' : undefined" @value-change="emit('change', $event)">
      <PasswordInputControl :aria-label="label" />
      <PasswordInputToggle :aria-label="t('Show or hide password')" />
    </PasswordInput>
  </LabelledField>
</template>
