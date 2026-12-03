<script setup lang="ts">
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

import { auth, DEMO_PASSWORD, isEmail } from "./service"
import { LabelledField } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"
import Password from "./Password.vue"

defineOptions({ inheritAttrs: false })

const { state, actions } = useStore()
const router = useRouter()
const email = ref(router.query.get("email") ?? "")
const password = ref("")
const errors = ref<Record<string, string>>({})
const busy = ref(false)

function setEmail(value: string) {
  email.value = value
  errors.value = {}
}

function setPassword(value: string) {
  password.value = value
  errors.value = {}
}

function fillIn() {
  setEmail("niamh@tidelineprints.com")
  setPassword(DEMO_PASSWORD)
}

async function submit() {
  if (busy.value) return
  const next: Record<string, string> = {}
  if (!isEmail(email.value)) next.email = "Enter your email, like you@example.com."
  if (!password.value) next.password = "Enter your password."
  errors.value = next
  if (Object.keys(next).length) return
  busy.value = true
  const result = await auth.signIn(state, email.value, password.value)
  busy.value = false
  if (!result.ok) {
    errors.value = { [result.field ?? "password"]: result.error }
    return
  }
  if (result.needsCode) return router.navigate(`/verify?member=${result.memberId}`)
  actions.signIn(result.memberId)
  router.navigate("/")
}
</script>

<template>
  <AuthFrame title="Sign in" :description="`to the ${state.settings.name} admin`">
    <template #footer>New to Backroom? <AuthLink to="/sign-up">Create an account</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <LabelledField label="Email" :error="errors.email">
        <Input type="email" autocomplete="username" autofocus data-page-autofocus :value="email" @value-change="setEmail" />
      </LabelledField>
      <Password label="Password" autocomplete="current-password" :value="password" :error="errors.password" @change="setPassword" />
      <div class="-mt-1 flex justify-end">
        <AuthLink :to="`/forgot-password${isEmail(email) ? `?email=${encodeURIComponent(email)}` : ''}`">Forgot your password?</AuthLink>
      </div>
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full">{{ busy ? 'Signing in…' : 'Sign in' }}</Button>
    </form>
    <div class="flex items-center justify-between gap-3 rounded-[12px] bg-muted/70 px-3.5 py-3 text-[12px]">
      <span class="text-muted-foreground">
        Sample login: <span class="font-medium text-foreground">niamh@tidelineprints.com</span>, password <span class="font-medium text-foreground">{{ DEMO_PASSWORD }}</span>
      </span>
      <Button size="sm" @click="fillIn">Fill in</Button>
    </div>
  </AuthFrame>
</template>
