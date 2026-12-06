<script setup lang="ts">
import { withSource } from "@ui-sdk/vue/observe"
import { reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Input } from "@/components/keyframery/input"

import { currentAgentSource } from "../agent"
import { authAddress } from "../auth"
import { auth, isEmail, passwordRules } from "../auth-service"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { useRouter } from "../router"
import { SeatLimitError, useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"
import Password from "./Password.vue"
import Rules from "./Rules.vue"

defineOptions({ inheritAttrs: false })
const t = useT()
const { state, actions } = useStore()
const router = useRouter()
const form = reactive({ name: "", email: "", password: "" })
const agreed = ref(false)
const errors = ref<Record<string, string>>({})
const busy = ref(false)
const set = (key: keyof typeof form, value: string) => {
  form[key] = value
  errors.value = { ...errors.value, [key]: "", form: "" }
}
const agree = (next: unknown) => {
  agreed.value = next === true
  errors.value = { ...errors.value, terms: "" }
}

async function submit() {
  if (busy.value) return
  const { name, email: enteredEmail, password } = form
  const next: Record<string, string> = {}
  if (!name.trim()) next.name = t("Enter your name.")
  if (!isEmail(enteredEmail)) next.email = t("Enter your email, like you@example.com.")
  const failed = passwordRules.find((rule) => !rule.test(password))
  if (failed) next.password = t("Your password doesn't meet the requirements below.")
  if (!agreed.value) next.terms = t("Agree to the terms to continue.")
  errors.value = next
  if (Object.keys(next).length) return
  busy.value = true
  const email = enteredEmail.trim().toLowerCase()
  const source = currentAgentSource()
  const result = await auth.register(state, email)
  busy.value = false
  if (!result.ok) {
    errors.value = { [result.field ?? "email"]: t(result.error) }
    return
  }
  try {
    const member = withSource(source, () => actions.registerMember({ name: name.trim(), email, password }))
    router.navigate(authAddress(router, `/verify-email?challenge=${auth.issueVerification(member.id)}`))
  } catch (error) {
    if (!(error instanceof Error)) throw error
    errors.value = { form: error instanceof SeatLimitError ? t("This workspace is full. Ask an admin for a seat.") : error.message }
  }
}
</script>

<template>
  <AuthFrame layouts :title="t('Create your account')" :description="t('Manage scheduling, customer relationships and billing for your clinics.')">
    <template #footer>{{ t("Already have an account?") }} <AuthLink to="/sign-in">{{ t("Sign in") }}</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <LabelledField :label="t('Your name')" :error="errors.name">
        <Input autocomplete="name" autofocus data-page-autofocus :disabled="busy" :value="form.name" @value-change="set('name', $event)" />
      </LabelledField>
      <LabelledField :label="t('Work email')" :error="errors.email">
        <Input type="email" autocomplete="email" dir="ltr" :disabled="busy" :value="form.email" @value-change="set('email', $event)" />
      </LabelledField>
      <div class="flex flex-col gap-2">
        <Password :label="t('Password')" autocomplete="new-password" :disabled="busy" :value="form.password" :error="errors.password" @change="set('password', $event)" />
        <Rules :password="form.password" />
      </div>
      <div class="flex flex-col gap-1.5">
        <label class="flex items-start gap-2.5 text-[13px]">
          <Checkbox :disabled="busy" :checked="agreed" class="mt-0.5" @checked-change="agree" />
          <span class="text-muted-foreground">{{ t("I agree to the workspace terms.") }}</span>
        </label>
        <p v-if="errors.terms" role="alert" class="text-[12px] text-destructive">{{ errors.terms }}</p>
        <AuthLink to="/terms?from=sign-up">{{ t("Read the workspace terms") }}</AuthLink>
      </div>
      <p v-if="errors.form" role="alert" class="text-[12px] text-destructive">{{ errors.form }}</p>
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full" :data-agent-confirm="`Creates a Larkspur account for ${form.name.trim() || form.email.trim()}`">
        {{ busy ? t("Creating your account…") : t("Create account") }}
      </Button>
    </form>
  </AuthFrame>
</template>
