<script lang="ts">
import type { ApiKey } from "../data"

export type IssuedApiKey = ApiKey & { token: string }
</script>

<script setup lang="ts">
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import { API_SCOPES } from "../data"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: []; create: [key: IssuedApiKey] }>()
const { actions } = useStore()
const t = useT()
const name = ref("")
const scopes = ref<ApiKey["scopes"]>([])
const invalid = ref(false)
function submit() {
  if (!name.value.trim() || !scopes.value.length) {
    invalid.value = true
    return
  }
  emit("create", actions.createApiKey({ name: name.value.trim(), scopes: scopes.value }))
}
const toggle = (scope: ApiKey["scopes"][number], checked: boolean) => {
  scopes.value = checked ? [...scopes.value, scope] : scopes.value.filter((value) => value !== scope)
}
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Create API key") }}</DialogTitle>
          <DialogDescription>{{ t("Choose the API operations this key can perform.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Key name')" :error="invalid && !name.trim() ? t('Enter a name for this key.') : null">
          <Input :value="name" :maxlength="80" :placeholder="t('e.g. Appointment sync')" @input="name = ($event.target as HTMLInputElement).value" />
        </LabelledField>
        <fieldset class="flex min-w-0 flex-col gap-2.5">
          <legend class="mb-2 text-[13px] font-medium">{{ t("Scopes") }}</legend>
          <label v-for="scope in API_SCOPES" :key="scope" class="flex items-center gap-2.5 text-[13px]">
            <Checkbox :checked="scopes.includes(scope)" @checked-change="(checked) => toggle(scope, checked === true)" />
            <code dir="ltr">{{ scope }}</code>
          </label>
          <p v-if="invalid && !scopes.length" role="alert" class="text-xs text-destructive">{{ t("Choose at least one scope.") }}</p>
        </fieldset>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :data-agent-confirm="`Creates API key ${name.trim()} with scopes ${scopes.join(', ')}`">{{ t("Create key") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
