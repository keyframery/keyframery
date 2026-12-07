<script setup lang="ts">
import { reactive, ref } from "vue"

import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/keyframery/password-input"

import { checkPassword, passwordRules } from "../auth-service"
import type { Member } from "../data"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { FormCard } from "../settings-kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ person: Member }>()
const { state, actions } = useStore()
const t = useT()
const emptyPassword = { current: "", next: "", confirm: "" }
type Key = keyof typeof emptyPassword
const draft = reactive({ ...emptyPassword })
const errors = ref<Partial<Record<Key, string>>>({})
function save() {
  const next: typeof errors.value = {}
  if (!checkPassword(state, props.person.email, draft.current)) next.current = t("That is not your current password.")
  if (!passwordRules.every((rule) => rule.test(draft.next))) next.next = t("Use at least 8 characters, a number and a symbol.")
  else if (draft.next === draft.current) next.next = t("Choose a different password.")
  if (draft.next !== draft.confirm) next.confirm = t("The new passwords do not match.")
  errors.value = next
  if (Object.keys(next).length) return
  actions.setPassword(props.person.email, draft.next)
  Object.assign(draft, emptyPassword)
}
function set(key: Key, value: string) {
  draft[key] = value
  errors.value = { ...errors.value, [key]: "" }
}
const fields = [
  { key: "current", label: "Current password", autocomplete: "current-password", wide: true },
  { key: "next", label: "New password", autocomplete: "new-password", wide: false },
  { key: "confirm", label: "Confirm new password", autocomplete: "new-password", wide: false },
] as const
</script>

<template>
  <FormCard
    :title="t('Password')"
    :description="t('Use at least 8 characters, a number and a symbol.')"
    :dirty="Object.values(draft).some(Boolean)"
    :confirm="`Changes the password for ${person.name}`"
    :save-label="t('Change password')"
    @save="save"
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <div v-for="field in fields" :key="field.key" :class="field.wide ? 'sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]' : 'contents'">
        <LabelledField :label="t(field.label)" :error="errors[field.key]">
          <PasswordInput :autocomplete="field.autocomplete" :value="draft[field.key]" @value-change="(value: string) => set(field.key, value)">
            <PasswordInputControl :aria-label="t(field.label)" />
            <PasswordInputToggle :aria-label="t('Show or hide password')" />
          </PasswordInput>
        </LabelledField>
      </div>
    </div>
  </FormCard>
</template>
