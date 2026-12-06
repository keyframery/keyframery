<script setup lang="ts">
import { Laptop, ShieldCheck, Smartphone } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { AccountSession } from "../data"
import { date, time } from "../format"
import { translate, useT } from "../i18n"
import { icon } from "../kit"
import { RemovalDialog } from "../settings-kit"
import { useShellState } from "../shell-state"
import { me, useStore } from "../store"
import DisableTwoStepDialog from "./DisableTwoStepDialog.vue"
import PasswordForm from "./PasswordForm.vue"
import TwoStepDialog from "./TwoStepDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const { setOpen } = useShellState()
const t = useT()
const person = computed(() => me(state))
const language = computed(() => state.appearance.language)
const setup = ref(false)
const disable = ref(false)
const session = ref<AccountSession | null>(null)
const device = (item: AccountSession) => /phone|mobile|android/i.test(item.device) ? Smartphone : Laptop
const removal = computed(() => session.value ? {
  title: t("Sign out this device?"), description: t("This device will need your password to sign in again."),
  label: t("Sign out"), confirm: `Signs ${person.value?.name ?? "the account"} out of ${session.value.device}`,
  run: () => actions.revokeSession(session.value!.id),
} : null)
</script>

<template>
  <PasswordForm v-if="person" :key="person.id" :person="person" />
  <Card>
    <CardHeader>
      <CardTitle>{{ t("Two-step sign-in") }}</CardTitle>
      <CardDescription>{{ t("Use a code from your authenticator app after your password.") }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span class="inline-flex items-center gap-2.5">
          <ShieldCheck v-bind="icon" class="text-muted-foreground" />
          <Badge :variant="state.account.twoStep ? 'success' : 'outline'">{{ state.account.twoStep ? t("Enabled") : t("Disabled") }}</Badge>
        </span>
        <Button @click="state.account.twoStep ? (disable = true) : (setup = true)">
          {{ state.account.twoStep ? t("Turn off") : t("Set up") }}
        </Button>
      </div>
    </CardContent>
  </Card>
  <Card>
    <CardHeader>
      <CardTitle>{{ t("Active sessions") }}</CardTitle>
      <CardDescription>{{ t("Devices signed in to your account.") }}</CardDescription>
    </CardHeader>
    <CardContent>
      <ul class="divide-y divide-border">
        <li v-for="item in state.account.sessions" :key="item.id" class="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><component :is="device(item)" v-bind="icon" /></span>
            <div class="min-w-0">
              <span class="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                {{ item.device }}
                <Badge v-if="item.current" variant="outline">{{ t("This device") }}</Badge>
              </span>
              <span class="mt-0.5 block text-xs text-muted-foreground">{{ item.browser }} · {{ item.location }}</span>
              <span class="mt-0.5 block text-xs text-muted-foreground">{{ date(item.lastActive, language) }} · {{ time(item.lastActive, language) }}</span>
            </div>
          </div>
          <Button size="sm" :aria-label="`${t('Sign out')} · ${item.device}`" @click="item.current ? setOpen('signOut', true) : (session = item)">{{ t("Sign out") }}</Button>
        </li>
      </ul>
    </CardContent>
  </Card>
  <Card>
    <CardHeader>
      <CardTitle>{{ t("Security log") }}</CardTitle>
      <CardDescription>{{ t("Recent sign-ins and changes to your account.") }}</CardDescription>
    </CardHeader>
    <CardContent>
      <ul v-if="state.account.securityLog.length" class="divide-y divide-border">
        <li v-for="item in state.account.securityLog" :key="item.id" class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
          <div class="min-w-0">
            <div class="font-medium">{{ translate(language, item.title) }}</div>
            <div class="mt-0.5 text-xs text-muted-foreground">{{ translate(language, item.detail) }}</div>
          </div>
          <span class="text-xs text-muted-foreground tabular-nums">{{ date(item.at, language) }} · {{ time(item.at, language) }}</span>
        </li>
      </ul>
      <p v-else class="text-muted-foreground">{{ t("No recent security events.") }}</p>
    </CardContent>
  </Card>
  <TwoStepDialog v-if="setup && person" :person="person" @close="setup = false" />
  <DisableTwoStepDialog v-if="disable && person" :person="person" @close="disable = false" />
  <RemovalDialog :removal="removal" @close="session = null" />
</template>
