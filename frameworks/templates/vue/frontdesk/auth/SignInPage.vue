<script setup lang="ts">
import { withSource } from "@ui-sdk/vue/observe"
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"

import { currentAgentSource } from "../agent"
import { authAddress, authDestination } from "../auth"
import { auth, DEMO_MODE, DEMO_PASSWORD, isEmail } from "../auth-service"
import { demoMember } from "../data"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"
import Password from "./Password.vue"
import SocialSignIn from "./SocialSignIn.vue"

defineOptions({ inheritAttrs: false })
const t = useT()
const { state, actions } = useStore()
const router = useRouter()
const email = ref(router.query.get("email") ?? "")
const password = ref("")
const errors = ref<Record<string, string>>({})
const busy = ref(false)

const setEmail = (value: string) => { email.value = value; errors.value = {} }
const setPassword = (value: string) => { password.value = value; errors.value = {} }
const fillIn = () => { email.value = demoMember.email; password.value = DEMO_PASSWORD; errors.value = {} }

async function submit() {
  if (busy.value) return
  const next: Record<string, string> = {}
  if (!isEmail(email.value)) next.email = t("Enter your email, like you@example.com.")
  if (!password.value) next.password = t("Enter your password.")
  errors.value = next
  if (Object.keys(next).length) return
  busy.value = true
  const source = currentAgentSource()
  const result = await auth.signIn(state, email.value, password.value)
  busy.value = false
  if (!result.ok) {
    errors.value = { [result.field ?? "password"]: t(result.error) }
    return
  }
  const destination = authDestination(router)
  const returnTo = destination === "/" ? "" : `&next=${encodeURIComponent(destination)}`
  if (result.verification) return router.navigate(authAddress(router, `/verify-email?challenge=${result.verification}${returnTo}`))
  if (result.challenge) return router.navigate(authAddress(router, `/two-step?challenge=${result.challenge}${returnTo}`))
  withSource(source, () => actions.signIn(result.memberId))
  router.navigate(destination)
}
</script>

<template>
  <AuthFrame layouts :title="t('Sign in')" :description="t('to the {workspace} workspace').replace('{workspace}', () => state.settings.name)">
    <template #footer>{{ t("New to Larkspur?") }} <AuthLink to="/sign-up">{{ t("Create an account") }}</AuthLink></template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <LabelledField :label="t('Email')" :error="errors.email">
        <Input type="email" autocomplete="username" dir="ltr" autofocus data-page-autofocus :value="email" @value-change="setEmail" />
      </LabelledField>
      <Password :label="t('Password')" autocomplete="current-password" :value="password" :error="errors.password" @change="setPassword" />
      <div class="-mt-1 flex justify-end">
        <AuthLink :to="`/forgot-password${isEmail(email) ? `?email=${encodeURIComponent(email)}` : ''}`">{{ t("Forgot your password?") }}</AuthLink>
      </div>
      <Button variant="primary" size="lg" type="submit" :disabled="busy" class="w-full" :data-agent-confirm="`Signs in to ${state.settings.name} as ${email.trim() || 'the specified account'}`">
        {{ busy ? t("Signing in…") : t("Sign in") }}
      </Button>
    </form>
    <div v-if="DEMO_MODE" class="flex items-center justify-between gap-3 rounded-[12px] bg-muted/70 px-3.5 py-3 text-[12px]">
      <span class="text-muted-foreground">
        {{ t("Sample login") }} · <bdi class="font-medium text-foreground">{{ demoMember.email }}</bdi><br />{{ t("Password") }} · <bdi class="font-medium text-foreground">{{ DEMO_PASSWORD }}</bdi>
      </span>
      <Button size="sm" @click="fillIn">{{ t("Fill in") }}</Button>
    </div>
    <SocialSignIn />
  </AuthFrame>
</template>
