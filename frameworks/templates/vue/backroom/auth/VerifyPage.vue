<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue"
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/keyframery/otp-input"

import { auth, DEMO_CODE } from "./service"
import { LabelledField } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import AuthLink from "./AuthLink.vue"

defineOptions({ inheritAttrs: false })

const { state, actions, toaster } = useStore()
const router = useRouter()
const memberId = computed(() => router.query.get("member") ?? "")
const member = computed(() => state.team.find((m) => m.id === memberId.value))
const code = ref("")
const error = ref<string | null>(null)
const busy = ref(false)
const resendIn = ref(30)

if (typeof window !== "undefined") {
  watch(resendIn, (seconds, _, onCleanup) => {
    if (seconds <= 0) return
    const timer = window.setTimeout(() => resendIn.value--, 1000)
    onCleanup(() => window.clearTimeout(timer))
  }, { immediate: true })
}

function setCode(value: string) {
  code.value = value
  error.value = null
}

async function check(value: string) {
  if (value.length < 6 || busy.value) return
  const id = memberId.value
  busy.value = true
  const result = await auth.verifyCode(id, value)
  busy.value = false
  if (!result.ok) {
    error.value = result.error
    code.value = ""
    return
  }
  actions.signIn(id)
  router.navigate("/")
}

function resend() {
  resendIn.value = 30
  toaster.success("A new code is on its way", { description: `By text to the phone ending ${memberId.value === "m1" ? "48" : "12"}` })
}
</script>

<template>
  <AuthFrame v-if="!member" title="This sign-in has expired" description="Start again with your email and password.">
    <Button variant="primary" size="lg">
      <template #render="{ props, children }">
        <a @click="linkProps(router, '/sign-in').onClick($event)" v-bind="props" :href="router.href('/sign-in')"><component :is="children" /></a>
      </template>
      Back to sign in
    </Button>
  </AuthFrame>
  <AuthFrame v-else title="Enter your code">
    <template #description>Open your authenticator app and enter the six-digit code for {{ member.email }}.</template>
    <template #footer>
      <AuthLink to="/sign-in"><ArrowLeft :size="14" :stroke-width="1.75" aria-hidden="true" class="rtl:-scale-x-100" /> Use a different account</AuthLink>
    </template>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="check(code)">
      <LabelledField label="Code" :error="error">
        <OTPInput :max-length="6" :value="code" autofocus data-page-autofocus aria-label="Six-digit code" @value-change="setCode" @value-commit="check">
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
      <Button variant="primary" size="lg" type="submit" :disabled="busy || code.length < 6" class="w-full">{{ busy ? 'Checking…' : 'Verify' }}</Button>
    </form>
    <div class="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
      <span>Sample code: <span class="font-medium text-foreground">{{ DEMO_CODE }}</span></span>
      <Button size="sm" variant="ghost" :disabled="resendIn > 0" @click="resend">{{ resendIn > 0 ? `Send by text in ${resendIn}s` : 'Send by text instead' }}</Button>
    </div>
  </AuthFrame>
</template>
