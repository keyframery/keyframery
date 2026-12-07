<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue"
import { withSource } from "@ui-sdk/vue/observe"
import { computed, mergeProps, onScopeDispose, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/keyframery/otp-input"

import { currentAgentSource } from "../agent"
import { authAddress, authDestination } from "../auth"
import { auth, checkSecondFactor, DEMO_CODE, DEMO_MODE } from "../auth-service"
import { demoMember } from "../data"
import { count, fill } from "../format"
import { useT } from "../i18n"
import { icon, LabelledField } from "../kit"
import { linkProps, useRouter } from "../router"
import { toaster, useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ kind: "two-step" | "verify-email" }>()
const t = useT()
const { state, actions } = useStore()
const router = useRouter()
const challenge = computed(() => router.query.get("challenge") ?? "")
const preview = computed(() => !challenge.value && state.session?.memberId === demoMember.id && !state.session.locked)
const invalidChallenge = ref<string>()
const member = computed(() => preview.value ? demoMember : invalidChallenge.value === challenge.value ? undefined : auth.challengeMember(state, challenge.value, props.kind))
const emailCode = computed(() => props.kind === "verify-email")
const code = ref("")
const error = ref<string | null>(null)
const busy = ref(false)
const resendIn = ref(30)
const resending = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(resendIn, (left) => {
  clearTimeout(timer)
  if (left > 0 && typeof window !== "undefined") timer = setTimeout(() => resendIn.value--, 1000)
}, { immediate: true })
onScopeDispose(() => clearTimeout(timer))

const setCode = (value: string) => { code.value = value; error.value = null }

async function check(value: string) {
  if (!member.value || value.length < 6 || busy.value) return
  if (preview.value) {
    const valid = emailCode.value ? DEMO_MODE && value === DEMO_CODE : await checkSecondFactor(value)
    if (valid) router.navigate(authDestination(router))
    else error.value = t("That code isn't right. Check it and try again.")
    return
  }
  busy.value = true
  const source = currentAgentSource()
  const submitted = challenge.value
  const result = await auth.verifyCode(state, submitted, value, props.kind)
  busy.value = false
  if (!result.ok) {
    if (!auth.challengeMember(state, submitted, props.kind)) invalidChallenge.value = submitted
    error.value = t(result.error)
    code.value = ""
    return
  }
  withSource(source, () => emailCode.value ? actions.verifyEmail(result.memberId) : actions.signIn(result.memberId))
  router.navigate(authDestination(router))
}

async function resend() {
  if (!preview.value) {
    resending.value = true
    const submitted = challenge.value
    const result = await auth.resendCode(state, submitted, props.kind)
    resending.value = false
    if (!result.ok) {
      invalidChallenge.value = submitted
      error.value = t(result.error)
      return
    }
  }
  resendIn.value = 30
  toaster.success(t("A new code is on its way"), { description: t("Use the sample code on this screen.") })
}
</script>

<template>
  <AuthFrame v-if="!member" layouts :title="t(emailCode ? 'This verification has expired' : 'This sign-in has expired')" :description="error ?? t('Start again with your email and password.')">
    <Button variant="primary" size="lg">
      <template #render="{ props: part, children }">
        <a v-bind="mergeProps(part, linkProps(router, authAddress(router, '/sign-in')))"><component :is="children" /></a>
      </template>
      {{ t("Back to sign in") }}
    </Button>
  </AuthFrame>
  <AuthFrame v-else layouts :title="emailCode ? t('Verify your email') : t('Enter your code')">
    <template #description>
      {{ emailCode ? t("Enter the six-digit code sent to") : t("Enter the six-digit code from your authenticator app for") }}
      <bdi class="font-medium text-foreground">{{ member.email }}</bdi>.
    </template>
    <template #footer>
      <AuthLink to="/sign-in"><ArrowLeft v-bind="icon" :size="14" class="rtl:-scale-x-100" /> {{ t("Use a different account") }}</AuthLink>
    </template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="check(code)">
      <LabelledField :label="t('Code')" :error="error">
        <OTPInput :data-agent-confirm="`Verifies the sign-in for ${member.name}`" :max-length="6" pattern="digits" input-mode="numeric" :value="code" auto-complete="one-time-code" autofocus data-page-autofocus dir="ltr" :aria-label="t('Six-digit code')" @value-change="setCode">
          <OTPInputGroup>
            <OTPInputSlot :index="0" />
            <OTPInputSlot :index="1" />
            <OTPInputSlot :index="2" />
          </OTPInputGroup>
          <OTPInputSeparator />
          <OTPInputGroup>
            <OTPInputSlot :index="3" />
            <OTPInputSlot :index="4" />
            <OTPInputSlot :index="5" />
          </OTPInputGroup>
        </OTPInput>
      </LabelledField>
      <Button variant="primary" size="lg" type="submit" :disabled="busy || code.length < 6" class="w-full" :data-agent-confirm="`Verifies the sign-in for ${member.name}`">
        {{ busy ? t("Checking…") : t("Verify") }}
      </Button>
    </form>
    <div class="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
      <span v-if="DEMO_MODE">{{ t("Sample code:") }} <bdi class="font-medium text-foreground">{{ DEMO_CODE }}</bdi></span>
      <Button size="sm" variant="ghost" :disabled="resendIn > 0 || resending" :data-agent-confirm="`Requests a new sample code for ${member.name}`" @click="resend">
        {{ resendIn > 0 ? fill(t("Resend in {seconds}s"), { seconds: count(resendIn, t.language) }) : t("Resend code") }}
      </Button>
    </div>
  </AuthFrame>
</template>
