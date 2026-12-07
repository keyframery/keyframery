<script setup lang="ts">
/* A label, a control, an optional hint and an error that shows while `error` is set. */
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/keyframery/field"
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<{ label?: string; hint?: string; error?: string | null; name?: string }>()
</script>

<template>
  <Field v-bind="$attrs" :name="name" :invalid="!!error" :class="cn('flex min-w-0 flex-col gap-1.5', $attrs.class as string | undefined)">
    <FieldLabel><slot name="label">{{ label }}</slot></FieldLabel>
    <slot />
    <FieldDescription v-if="(hint || $slots.hint) && !error"><slot name="hint">{{ hint }}</slot></FieldDescription>
    <FieldError v-if="error">{{ error }}</FieldError>
  </Field>
</template>
