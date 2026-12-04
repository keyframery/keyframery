<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"

import { auth, passwordRules } from "./service"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"
import Password from "./Password.vue"
import Rules from "./Rules.vue"

defineOptions({ inheritAttrs: false })

const router = useRouter()
const { toaster } = useStore()
const email = computed(() => router.query.get("email") ?? "")
const token = computed(() => router.query.get("token") ?? "")
const password = ref("")
const confirm = ref("")
const errors = ref<Record<string, string>>({})
const busy = ref(false)

function setPassword(value: string) {
  password.value = value
  errors.value = {}
}

function setConfirm(value: string) {
  confirm.value = value
  errors.value = {}
}

async function submit() {
  if (busy.value) return
  const next: Record<string, string> = {}
  const failed = passwordRules.find((rule) => !rule.test(password.value))
  if (failed) next.password = `Your password needs ${failed.label.toLowerCase()}.`
  if (confirm.value !== password.value) next.confirm = "The two passwords don't match."
  errors.value = next
  if (Object.keys(next).length) return
  busy.value = true
  const result = await auth.resetPassword(email.value, token.value, password.value)
  busy.value = false
  if (!result.ok) {
    errors.value = { password: result.error }
    return
  }
  toaster.success("Password changed", { description: "Sign in with your new password." })
  router.navigate(`/sign-in?email=${encodeURIComponent(email.value)}`)
}
</script>

<template>
  <AuthFrame v-if="!token" title="This link doesn't work" description="It may be incomplete or too old. Ask for a new one.">
    <template #footer><AuthLink to="/sign-in">Back to sign in</AuthLink></template>
    <Button variant="primary" size="lg">
      <template #render="{ props, children }">
        <a @click="linkProps(router, '/forgot-password').onClick($event)" v-bind="props" :href="router.href('/forgot-password')"><component :is="children" /></a>
      </template>
      Send a new link
    </Button>
  </AuthFrame>
  <AuthFrame v-else title="Choose a new password" :description="email ? `For ${email}.` : 'For your account.'">
    <template #footer><AuthLink to="/sign-in">Back to sign in</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <div class="flex flex-col gap-2">
        <Password auto-focus-on-arrival label="New password" autocomplete="new-password" :value="password" :error="errors.password" @change="setPassword" />
        <Rules :password="password" />
      </div>
      <Password label="Repeat the password" autocomplete="new-password" :value="confirm" :error="errors.confirm" @change="setConfirm" />
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full">{{ busy ? 'Saving…' : 'Save and sign in' }}</Button>
    </form>
  </AuthFrame>
</template>
