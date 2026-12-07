<script setup lang="ts">
import { Copy } from "@lucide/vue"
import { withSource } from "@ui-sdk/vue/observe"
import { onBeforeUnmount, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/keyframery/otp-input"

import { currentAgentSource } from "../agent"
import { checkSecondFactor, DEMO_CODE, DEMO_MODE, DEMO_TOTP_SECRET } from "../auth-service"
import type { Member } from "../data"
import { useT } from "../i18n"
import { icon, LabelledField } from "../kit"
import { copyText } from "../settings-kit"
import { AUTHENTICATOR_QR } from "../settings-qr"
import { toaster, useStore } from "../store"

defineOptions({ inheritAttrs: false })
defineProps<{ person: Member }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const t = useT()
const code = ref("")
const error = ref("")
const pending = ref(false)
let closed = false
onBeforeUnmount(() => { closed = true })

async function submit() {
  if (pending.value || code.value.length !== 6) return
  const source = currentAgentSource()
  pending.value = true
  const valid = await checkSecondFactor(code.value).catch(() => false)
  if (closed) return
  pending.value = false
  if (!valid) {
    error.value = t("That code did not match. Try the latest code.")
    return
  }
  withSource(source, () => actions.setTwoStep(true))
  emit("close")
}
const copy = () => void copyText(DEMO_TOTP_SECRET, () => toaster.success(t("Copied")), () => toaster.error(t("Clipboard unavailable")))
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Set up two-step sign-in") }}</DialogTitle>
          <DialogDescription>{{ t("Scan this QR code with your authenticator app, then enter the six-digit code.") }}</DialogDescription>
        </DialogHeader>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
          <img class="size-[132px] shrink-0 rounded-[9px] bg-white ring-1 ring-border" :src="AUTHENTICATOR_QR" :alt="t('Authenticator setup QR code')" width="132" height="132">
          <div class="min-w-0">
            <p class="text-xs text-muted-foreground">{{ t("Manual setup key") }}</p>
            <p class="mt-1 font-mono text-xs font-medium" dir="ltr">{{ DEMO_TOTP_SECRET }}</p>
            <Button size="sm" class="mt-2" @click="copy">
              <Copy v-bind="icon" />
              {{ t("Copy") }}
            </Button>
          </div>
        </div>
        <LabelledField :label="t('Verification code')" :error="error" :hint="DEMO_MODE ? t('Demo code: {code}').replace('{code}', DEMO_CODE) : undefined">
          <div dir="ltr" class="self-start">
            <OTPInput :aria-label="t('Verification code')" :value="code" :disabled="pending" :max-length="6" @value-change="(value: string) => { code = value; error = '' }">
              <OTPInputGroup>
                <OTPInputSlot v-for="index in [0, 1, 2]" :key="index" :index="index" />
              </OTPInputGroup>
              <OTPInputSeparator />
              <OTPInputGroup>
                <OTPInputSlot v-for="index in [3, 4, 5]" :key="index" :index="index" />
              </OTPInputGroup>
            </OTPInput>
          </div>
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :disabled="pending || code.length !== 6" :data-agent-confirm="`Enables two-step sign-in for ${person.name}`">
            {{ t("Enable two-step sign-in") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
