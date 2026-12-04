<script setup lang="ts">
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{
  title: string
  description?: string
  dirty: boolean
  resettable?: boolean
  saveLabel?: string
}>(), { saveLabel: "Save" })
const emit = defineEmits<{ save: []; reset: [] }>()
</script>

<template>
  <Card>
    <form novalidate @submit.prevent="emit('save')" class="flex flex-col gap-[inherit]">
      <CardHeader>
        <CardTitle>{{ title }}</CardTitle>
        <template v-if="description">
          <CardDescription>{{ description }}</CardDescription>
        </template>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <slot />
      </CardContent>
      <CardFooter class="justify-end gap-2 border-t border-border pt-4">
        <template v-if="resettable">
          <Button variant="ghost" :disabled="!dirty" @click="emit('reset')">Discard</Button>
        </template>
        <Button variant="primary" type="submit" :disabled="!dirty">{{ saveLabel }}</Button>
      </CardFooter>
    </form>
  </Card>
</template>
