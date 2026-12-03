<script setup lang="ts">
import { reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Checkbox, type CheckedState } from "@/components/keyframery/checkbox"
import { Input } from "@/components/keyframery/input"

import { auth, isEmail, passwordRules } from "./service"
import { LabelledField } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"
import Password from "./Password.vue"
import Rules from "./Rules.vue"

defineOptions({ inheritAttrs: false })

const { state, actions } = useStore()
const router = useRouter()
const form = reactive({ name: "", email: "", password: "" })
const agreed = ref(false)
const errors = ref<Record<string, string>>({})
const busy = ref(false)

function set(key: keyof typeof form, value: string) {
  form[key] = value
  errors.value[key] = ""
}

function setAgreed(value: CheckedState) {
  agreed.value = value === true
  errors.value.terms = ""
}

async function submit() {
  if (busy.value) return
  const next: Record<string, string> = {}
  if (!form.name.trim()) next.name = "Enter your name."
  if (!isEmail(form.email)) next.email = "Enter your email, like you@example.com."
  const failed = passwordRules.find((rule) => !rule.test(form.password))
  if (failed) next.password = `Your password needs ${failed.label.toLowerCase()}.`
  if (!agreed.value) next.terms = "Agree to the terms to continue."
  errors.value = next
  if (Object.keys(next).length) return
  busy.value = true
  const email = form.email.trim().toLowerCase()
  const result = await auth.register(state, form.name.trim(), email, form.password)
  busy.value = false
  if (!result.ok) {
    errors.value = { [result.field ?? "email"]: result.error }
    return
  }
  actions.register(form.name.trim(), email)
  router.navigate("/")
}
</script>

<template>
  <AuthFrame title="Create your account" description="Run your shop's orders, prints and customers in one place. Free for 14 days.">
    <template #footer>Already have an account? <AuthLink to="/sign-in">Sign in</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <LabelledField label="Your name" :error="errors.name">
        <Input autocomplete="name" autofocus data-page-autofocus :value="form.name" @value-change="set('name', $event)" />
      </LabelledField>
      <LabelledField label="Work email" :error="errors.email">
        <Input type="email" autocomplete="email" :value="form.email" @value-change="set('email', $event)" />
      </LabelledField>
      <div class="flex flex-col gap-2">
        <Password label="Password" autocomplete="new-password" :value="form.password" :error="errors.password" @change="set('password', $event)" />
        <Rules :password="form.password" />
      </div>
      <div class="flex flex-col gap-1.5">
        <label class="flex items-start gap-2.5 text-[13px]">
          <Checkbox :checked="agreed" class="mt-0.5" @checked-change="setAgreed" />
          <span class="text-muted-foreground">I agree to the terms of service and the privacy policy.</span>
        </label>
        <p v-if="errors.terms" class="text-[12px] text-destructive">{{ errors.terms }}</p>
      </div>
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full">{{ busy ? 'Creating your account…' : 'Create account' }}</Button>
    </form>
  </AuthFrame>
</template>
