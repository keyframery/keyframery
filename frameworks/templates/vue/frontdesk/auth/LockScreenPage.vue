<script setup lang="ts">
import { LockKeyhole } from "@lucide/vue"
import { withSource } from "@ui-sdk/vue/observe"
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"

import { currentAgentSource } from "../agent"
import { authAddress, authDestination } from "../auth"
import { auth, checkPassword, DEMO_MODE, DEMO_PASSWORD } from "../auth-service"
import { demoMember } from "../data"
import { useT } from "../i18n"
import { linkLook, PersonAvatar } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import AuthFrame from "./AuthFrame.vue"
import Password from "./Password.vue"
import SignedOutPage from "./SignedOutPage.vue"

defineOptions({ inheritAttrs: false })
const t = useT()
const { state, actions } = useStore()
const router = useRouter()
const member = computed(() => state.team.find((person) => person.id === state.session?.memberId))
const password = ref("")
const error = ref<string>()
const busy = ref(false)
const setPassword = (value: string) => { password.value = value; error.value = undefined }
const sampleHint = computed(() => DEMO_MODE && member.value?.id === demoMember.id && !state.passwords[member.value.email])

async function submit() {
  const person = member.value
  if (!person) return
  if (!password.value) {
    error.value = t("Enter your password.")
    return
  }
  if (busy.value) return
  busy.value = true
  const source = currentAgentSource()
  const result = state.session?.locked
    ? await auth.unlock(state, password.value)
    : { ok: checkPassword(state, person.email, password.value), error: "That password doesn't match this account." } as const
  busy.value = false
  if (!result.ok && result.error) {
    error.value = t(result.error)
    return
  }
  if (state.session?.locked) withSource(source, () => actions.unlockSession())
  if (router.path === "/lock-screen") {
    router.navigate(authDestination(router), { replace: true })
  }
}

function useDifferentAccount() {
  actions.signOut()
  router.navigate(authAddress(router, "/sign-in"))
}
</script>

<template>
  <SignedOutPage v-if="!member" />
  <AuthFrame v-else layouts :title="t('Unlock your session')" :description="t('Enter your password to continue where you left off.')">
    <template #footer>
      <Button size="sm" variant="ghost" :class="linkLook" :data-agent-confirm="`Signs ${member.name} out of Larkspur`" @click="useDifferentAccount">{{ t("Use a different account") }}</Button>
    </template>
    <div class="flex items-center gap-3 text-[13px]">
      <PersonAvatar :person="member" size="md" />
      <div class="min-w-0">
        <div class="font-medium">{{ member.name }}</div>
        <bdi class="block truncate text-muted-foreground">{{ member.email }}</bdi>
      </div>
    </div>
    <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
      <Password :label="t('Password')" autocomplete="current-password" :value="password" :error="error" auto-focus-on-arrival @change="setPassword">
        <template v-if="sampleHint" #hint>{{ t("Sample password") }} · <bdi>{{ DEMO_PASSWORD }}</bdi></template>
      </Password>
      <Button type="submit" variant="primary" size="lg" :disabled="busy" :data-agent-confirm="`Unlocks the session for ${member.name}`">
        <LockKeyhole aria-hidden="true" :size="16" :stroke-width="1.75" />
        {{ busy ? t("Unlocking…") : t("Unlock") }}
      </Button>
    </form>
  </AuthFrame>
</template>
