<script setup lang="ts">
import { MailCheck } from "@lucide/vue"
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

import { auth, isEmail } from "./service"
import { LabelledField } from "../kit"
import { linkProps, useRouter } from "../router"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"

defineOptions({ inheritAttrs: false })

const router = useRouter()
const email = ref(router.query.get("email") ?? "")
const error = ref<string | null>(null)
const busy = ref(false)
const sent = ref(false)

function setEmail(value: string) {
  email.value = value
  error.value = null
}

async function submit() {
  if (busy.value) return
  if (!isEmail(email.value)) {
    error.value = "Enter your email, like you@example.com."
    return
  }
  busy.value = true
  const result = await auth.requestReset(email.value)
  busy.value = false
  if (!result.ok) {
    error.value = result.error
    return
  }
  sent.value = true
}
</script>

<template>
  <AuthFrame v-if="sent" title="Check your email">
    <template #description>
      If there's an account for <span class="font-medium text-foreground">{{ email.trim() }}</span>, a link to reset the password is on its way. It works for one hour.
    </template>
    <template #footer><AuthLink to="/sign-in">Back to sign in</AuthLink></template>
    <div class="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
      <MailCheck :size="18" :stroke-width="1.75" aria-hidden="true" class="mt-0.5 shrink-0 text-muted-foreground" />
      <span class="flex flex-col gap-2">
        <span class="text-muted-foreground">This sample store has no real email. Open the link the email would hold:</span>
        <Button size="sm" class="self-start">
          <template #render="{ props, children }">
            <a @click="linkProps(router, `/reset-password?token=demo&email=${encodeURIComponent(email.trim())}`).onClick($event)" v-bind="props" :href="router.href(`/reset-password?token=demo&email=${encodeURIComponent(email.trim())}`)"><component :is="children" /></a>
          </template>
          Open the reset link
        </Button>
      </span>
    </div>
    <Button variant="ghost" @click="sent = false">Use a different email</Button>
  </AuthFrame>
  <AuthFrame v-else title="Reset your password" description="Enter the email you sign in with and we'll send you a link.">
    <template #footer><AuthLink to="/sign-in">Back to sign in</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <LabelledField label="Email" :error="error">
        <Input type="email" autocomplete="username" autofocus data-page-autofocus :value="email" @value-change="setEmail" />
      </LabelledField>
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full">{{ busy ? 'Sending…' : 'Send the link' }}</Button>
    </form>
  </AuthFrame>
</template>
