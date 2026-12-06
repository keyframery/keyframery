<script setup lang="ts">
import { MailCheck } from "@lucide/vue"
import { mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

import { authAddress } from "../auth"
import { auth, isEmail } from "../auth-service"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"

defineOptions({ inheritAttrs: false })
const t = useT()
const router = useRouter()
const { state } = useStore()
const email = ref(router.query.get("email") ?? "")
const error = ref<string | null>(null)
const busy = ref(false)
const sent = ref<{ token?: string } | null>(null)
const setEmail = (value: string) => { email.value = value; error.value = null }

async function submit() {
  if (busy.value) return
  if (!isEmail(email.value)) {
    error.value = t("Enter your email, like you@example.com.")
    return
  }
  busy.value = true
  const result = await auth.requestReset(state, email.value)
  busy.value = false
  if (!result.ok) {
    error.value = t(result.error)
    return
  }
  sent.value = { token: result.token }
}
</script>

<template>
  <AuthFrame v-if="sent" layouts :title="t('Check your email')">
    <template #description>
      {{ t("If an account exists for this email, a reset link is on its way. It works for one hour.") }}<br />
      <bdi class="font-medium text-foreground">{{ email.trim() }}</bdi>
    </template>
    <template #footer><AuthLink to="/sign-in">{{ t("Back to sign in") }}</AuthLink></template>
    <!-- Demo aid: this reveals whether an account exists. Remove it when sending real email. -->
    <div v-if="sent.token" class="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
      <MailCheck :size="18" :stroke-width="1.75" aria-hidden="true" class="mt-0.5 shrink-0 text-muted-foreground" />
      <span class="flex flex-col gap-2">
        <span class="text-muted-foreground">{{ t("Open the sample link to continue without email.") }}</span>
        <Button size="sm" class="self-start">
          <template #render="{ props: part, children }">
            <a v-bind="mergeProps(part, linkProps(router, authAddress(router, `/reset-password?token=${sent.token}`)))"><component :is="children" /></a>
          </template>
          {{ t("Open the reset link") }}
        </Button>
      </span>
    </div>
    <Button variant="ghost" @click="sent = null">{{ t("Use a different email") }}</Button>
  </AuthFrame>
  <AuthFrame v-else layouts :title="t('Reset your password')" :description="t(`Enter the email you sign in with and we'll send you a link.`)">
    <template #footer><AuthLink to="/sign-in">{{ t("Back to sign in") }}</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <LabelledField :label="t('Email')" :error="error">
        <Input type="email" autocomplete="username" dir="ltr" autofocus data-page-autofocus :value="email" @value-change="setEmail" />
      </LabelledField>
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full" :data-agent-confirm="`Requests a sample password reset link for ${email.trim()}`">
        {{ busy ? t("Sending…") : t("Send the link") }}
      </Button>
    </form>
  </AuthFrame>
</template>
