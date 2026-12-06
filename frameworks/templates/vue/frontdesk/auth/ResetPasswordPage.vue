<script setup lang="ts">
import { withSource } from "@ui-sdk/vue/observe"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"

import { currentAgentSource } from "../agent"
import { authAddress } from "../auth"
import { auth, passwordRules } from "../auth-service"
import { useT } from "../i18n"
import { linkProps, useRouter } from "../router"
import { toaster, useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"
import Password from "./Password.vue"
import Rules from "./Rules.vue"

defineOptions({ inheritAttrs: false })
const t = useT()
const { state, actions } = useStore()
const router = useRouter()
const token = computed(() => router.query.get("token") ?? "")
const invalidToken = ref<string>()
const email = computed(() => invalidToken.value === token.value ? "" : auth.challengeMember(state, token.value, "reset")?.email ?? "")
const password = ref("")
const confirm = ref("")
const errors = ref<Record<string, string>>({})
const busy = ref(false)
const setPassword = (value: string) => { password.value = value; errors.value = {} }
const setConfirm = (value: string) => { confirm.value = value; errors.value = {} }

async function submit() {
  if (busy.value) return
  const submittedPassword = password.value
  const submittedConfirmation = confirm.value
  const submittedToken = token.value
  const next: Record<string, string> = {}
  const failed = passwordRules.find((rule) => !rule.test(submittedPassword))
  if (failed) next.password = t("Your password doesn't meet the requirements below.")
  if (submittedConfirmation !== submittedPassword) next.confirm = t("The two passwords don't match.")
  errors.value = next
  if (Object.keys(next).length) return
  busy.value = true
  const source = currentAgentSource()
  const result = await auth.resetPassword(state, submittedToken)
  busy.value = false
  if (!result.ok) {
    invalidToken.value = submittedToken
    errors.value = { password: t(result.error) }
    return
  }
  withSource(source, () => actions.setPassword(result.email, submittedPassword))
  toaster.success(t("Password changed"), { description: t("Sign in with your new password.") })
  router.navigate(authAddress(router, `/sign-in?email=${encodeURIComponent(result.email)}`))
}
</script>

<template>
  <AuthFrame v-if="!email" layouts :title="t(`This link doesn't work`)" :description="errors.password || t('It may be incomplete or too old. Ask for a new one.')">
    <template #footer><AuthLink to="/sign-in">{{ t("Back to sign in") }}</AuthLink></template>
    <Button variant="primary" size="lg">
      <template #render="{ props: part, children }">
        <a v-bind="mergeProps(part, linkProps(router, authAddress(router, '/forgot-password')))"><component :is="children" /></a>
      </template>
      {{ t("Send a new link") }}
    </Button>
  </AuthFrame>
  <AuthFrame v-else layouts :title="t('Choose a new password')">
    <template #description>{{ t("For your account") }} · <bdi>{{ email }}</bdi></template>
    <template #footer><AuthLink to="/sign-in">{{ t("Back to sign in") }}</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <div class="flex flex-col gap-2">
        <Password :disabled="busy" auto-focus-on-arrival :label="t('New password')" autocomplete="new-password" :value="password" :error="errors.password" @change="setPassword" />
        <Rules :password="password" />
      </div>
      <Password :disabled="busy" :label="t('Repeat the password')" autocomplete="new-password" :value="confirm" :error="errors.confirm" @change="setConfirm" />
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full" :data-agent-confirm="`Resets the password for ${email || 'the specified account'}`">
        {{ busy ? t("Saving…") : t("Save and sign in") }}
      </Button>
    </form>
  </AuthFrame>
</template>
