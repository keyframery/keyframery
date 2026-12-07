<script lang="ts">
  import { Copy } from "@lucide/svelte"
  import { withSource } from "@ui-sdk/svelte/observe"
  import { onDestroy } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "$lib/components/keyframery/otp-input"

  import { currentAgentSource } from "./agent"
  import { checkSecondFactor, DEMO_CODE, DEMO_MODE, DEMO_TOTP_SECRET } from "./auth-service"
  import type { Member } from "./data"
  import { useT } from "./i18n"
  import { icon, LabelledField } from "./kit"
  import { copyText } from "./settings-kit"
  import { AUTHENTICATOR_QR } from "./settings-qr"
  import { toaster, useStore } from "./store.svelte"

  let { onClose, person }: { onClose: () => void; person: Member } = $props()
  const store = useStore()
  const t = useT()
  let code = $state("")
  let error = $state("")
  let pending = $state(false)
  let closed = false
  onDestroy(() => { closed = true })

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (pending || code.length !== 6) return
    const source = currentAgentSource()
    pending = true
    const valid = await checkSecondFactor(code).catch(() => false)
    if (closed) return
    pending = false
    if (!valid) {
      error = t("That code did not match. Try the latest code.")
      return
    }
    withSource(source, () => store.actions.setTwoStep(true))
    onClose()
  }
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form novalidate onsubmit={submit} class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Set up two-step sign-in")}</DialogTitle>
        <DialogDescription>{t("Scan this QR code with your authenticator app, then enter the six-digit code.")}</DialogDescription>
      </DialogHeader>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
        <img class="size-[132px] shrink-0 rounded-[9px] bg-white ring-1 ring-border" src={AUTHENTICATOR_QR} alt={t("Authenticator setup QR code")} width={132} height={132} />
        <div class="min-w-0">
          <p class="text-xs text-muted-foreground">{t("Manual setup key")}</p>
          <p class="mt-1 font-mono text-xs font-medium" dir="ltr">{DEMO_TOTP_SECRET}</p>
          <Button
            size="sm" class="mt-2"
            onclick={() => void copyText(DEMO_TOTP_SECRET, () => toaster.success(t("Copied")), () => toaster.error(t("Clipboard unavailable")))}
          ><Copy {...icon} />{t("Copy")}</Button>
        </div>
      </div>
      <LabelledField label={t("Verification code")} {error} hint={DEMO_MODE ? t("Demo code: {code}").replace("{code}", DEMO_CODE) : undefined}>
        <div dir="ltr" class="self-start">
          <OTPInput aria-label={t("Verification code")} value={code} disabled={pending} onValueChange={(value) => { code = value; error = "" }} maxLength={6}>
            <OTPInputGroup>{#each [0, 1, 2] as index (index)}<OTPInputSlot {index} />{/each}</OTPInputGroup>
            <OTPInputSeparator />
            <OTPInputGroup>{#each [3, 4, 5] as index (index)}<OTPInputSlot {index} />{/each}</OTPInputGroup>
          </OTPInput>
        </div>
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" disabled={pending || code.length !== 6} data-agent-confirm={`Enables two-step sign-in for ${person.name}`}>
          {t("Enable two-step sign-in")}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
