<script setup lang="ts">
/** A settings form saves one draft through one store action. */
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"

import { useT } from "../i18n"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ title: string; description?: string; dirty: boolean; confirm: string; saveLabel?: string; resettable?: boolean }>()
const emit = defineEmits<{ save: []; reset: [] }>()
const t = useT()
const submit = () => {
  if (props.dirty) emit("save")
}
</script>

<template>
  <Card>
    <form novalidate class="flex flex-col gap-[inherit]" @submit.prevent="submit">
      <CardHeader>
        <CardTitle>{{ title }}</CardTitle>
        <CardDescription v-if="description">{{ description }}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4"><slot /></CardContent>
      <CardFooter class="justify-end gap-2 border-t border-border pt-4">
        <Button v-if="resettable" type="button" variant="ghost" :disabled="!dirty" @click="emit('reset')">{{ t("Discard") }}</Button>
        <Button variant="primary" type="submit" :disabled="!dirty" :data-agent-confirm="confirm">{{ saveLabel ?? t("Save") }}</Button>
      </CardFooter>
    </form>
  </Card>
</template>
