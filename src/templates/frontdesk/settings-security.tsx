"use client"

import { withSource } from "@ui-sdk/react/observe"
import { Copy, Laptop, ShieldCheck, Smartphone } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/ui/otp-input"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input"

import { currentAgentSource } from "./agent"
import { checkPassword, checkSecondFactor, DEMO_CODE, DEMO_MODE, DEMO_TOTP_SECRET, passwordRules } from "./auth-service"
import type { AccountSession, Member } from "./data"
import { date, time } from "./format"
import { translate, useT } from "./i18n"
import { icon, LabelledField } from "./kit"
import { copyText, FormCard, RemovalDialog } from "./settings-kit"
import { AUTHENTICATOR_QR } from "./settings-qr"
import { useShellState } from "./shell-state"
import { me, toaster, useStore } from "./store"

export function SecuritySettings() {
  const { state, actions } = useStore()
  const { setOpen } = useShellState()
  const t = useT()
  const person = me(state)
  const { language } = state.appearance
  const [setup, setSetup] = React.useState(false)
  const [disable, setDisable] = React.useState(false)
  const [session, setSession] = React.useState<AccountSession | null>(null)
  const { sessions, twoStep, securityLog } = state.account
  return (
    <>
      {person && <PasswordForm key={person.id} person={person} />}
      <Card>
        <CardHeader>
          <CardTitle>{t("Two-step sign-in")}</CardTitle>
          <CardDescription>{t("Use a code from your authenticator app after your password.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2.5">
              <ShieldCheck {...icon} className="text-muted-foreground" />
              <Badge variant={twoStep ? "success" : "outline"}>{twoStep ? t("Enabled") : t("Disabled")}</Badge>
            </span>
            <Button onClick={() => twoStep ? setDisable(true) : setSetup(true)}>
              {twoStep ? t("Turn off") : t("Set up")}
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("Active sessions")}</CardTitle>
          <CardDescription>{t("Devices signed in to your account.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {sessions.map((item) => {
              const Device = /phone|mobile|android/i.test(item.device) ? Smartphone : Laptop
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><Device {...icon} /></span>
                    <div className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                        {item.device}
                        {item.current && <Badge variant="outline">{t("This device")}</Badge>}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{item.browser} · {item.location}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{date(item.lastActive, language)} · {time(item.lastActive, language)}</span>
                    </div>
                  </div>
                  <Button size="sm" aria-label={`${t("Sign out")} · ${item.device}`} onClick={() => item.current ? setOpen("signOut", true) : setSession(item)}>{t("Sign out")}</Button>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("Security log")}</CardTitle>
          <CardDescription>{t("Recent sign-ins and changes to your account.")}</CardDescription>
        </CardHeader>
        <CardContent>
          {securityLog.length ? (
            <ul className="divide-y divide-border">
              {securityLog.map((item) => (
                <li key={item.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="font-medium">{translate(language, item.title)}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{translate(language, item.detail)}</div>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">{date(item.at, language)} · {time(item.at, language)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">{t("No recent security events.")}</p>}
        </CardContent>
      </Card>
      {setup && person && <TwoStepDialog onClose={() => setSetup(false)} person={person} />}
      {disable && person && <DisableTwoStepDialog onClose={() => setDisable(false)} person={person} />}
      <RemovalDialog
        removal={session ? {
          title: t("Sign out this device?"), description: t("This device will need your password to sign in again."),
          label: t("Sign out"), confirm: `Signs ${person?.name ?? "the account"} out of ${session.device}`,
          run: () => actions.revokeSession(session.id),
        } : null}
        onClose={() => setSession(null)}
      />
    </>
  )
}

const emptyPassword = { current: "", next: "", confirm: "" }

function PasswordForm({ person }: { person: Member }) {
  const { state, actions } = useStore()
  const t = useT()
  const [draft, setDraft] = React.useState(emptyPassword)
  const [errors, setErrors] = React.useState<Partial<Record<keyof typeof draft, string>>>({})
  function save() {
    const next: typeof errors = {}
    if (!checkPassword(state, person.email, draft.current)) next.current = t("That is not your current password.")
    if (!passwordRules.every((rule) => rule.test(draft.next))) next.next = t("Use at least 8 characters, a number and a symbol.")
    else if (draft.next === draft.current) next.next = t("Choose a different password.")
    if (draft.next !== draft.confirm) next.confirm = t("The new passwords do not match.")
    setErrors(next)
    if (Object.keys(next).length) return
    actions.setPassword(person.email, draft.next)
    setDraft(emptyPassword)
  }
  const field = (key: keyof typeof draft, label: string, autoComplete: string) => (
    <LabelledField label={label} error={errors[key]}>
      <PasswordInput
        autoComplete={autoComplete}
        value={draft[key]}
        onValueChange={(value) => { setDraft((previous) => ({ ...previous, [key]: value })); setErrors((previous) => ({ ...previous, [key]: "" })) }}
      >
        <PasswordInputControl aria-label={label} />
        <PasswordInputToggle aria-label={t("Show or hide password")} />
      </PasswordInput>
    </LabelledField>
  )
  return (
    <FormCard
      title={t("Password")}
      description={t("Use at least 8 characters, a number and a symbol.")}
      dirty={Object.values(draft).some(Boolean)}
      confirm={`Changes the password for ${person.name}`}
      onSave={save}
      saveLabel={t("Change password")}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">{field("current", t("Current password"), "current-password")}</div>
        {field("next", t("New password"), "new-password")}
        {field("confirm", t("Confirm new password"), "new-password")}
      </div>
    </FormCard>
  )
}

function DisableTwoStepDialog({ onClose, person }: { onClose: () => void; person: Member }) {
  const { state, actions } = useStore()
  const t = useT()
  const [credential, setCredential] = React.useState("")
  const [error, setError] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const closed = React.useRef(false)
  React.useEffect(() => {
    closed.current = false
    return () => { closed.current = true }
  }, [])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending || !credential) return
    const source = currentAgentSource()
    setPending(true)
    const valid = checkPassword(state, person.email, credential) || await checkSecondFactor(credential).catch(() => false)
    if (closed.current) return
    setPending(false)
    if (!valid) {
      setError(t("Please enter your current password or a valid code."))
      return
    }
    withSource(source, () => actions.setTwoStep(false))
    onClose()
  }

  const label = t("Password or authenticator code")
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Turn off two-step sign-in?")}</DialogTitle>
            <DialogDescription>{t("Enter your current password or a valid code to turn off two-step sign-in.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={label} error={error}>
            <PasswordInput dir="ltr" autoComplete="current-password" value={credential} onValueChange={(value) => { setCredential(value); setError("") }}>
              <PasswordInputControl aria-label={label} />
              <PasswordInputToggle aria-label={t("Show or hide password")} />
            </PasswordInput>
          </LabelledField>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="destructive" disabled={pending || !credential} data-agent-confirm={`Disables two-step sign-in for ${person.name}`}>
              {t("Turn off")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function TwoStepDialog({ onClose, person }: { onClose: () => void; person: Member }) {
  const { actions } = useStore()
  const t = useT()
  const [code, setCode] = React.useState("")
  const [error, setError] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const closed = React.useRef(false)
  React.useEffect(() => {
    closed.current = false
    return () => { closed.current = true }
  }, [])
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending || code.length !== 6) return
    const source = currentAgentSource()
    setPending(true)
    const valid = await checkSecondFactor(code).catch(() => false)
    if (closed.current) return
    setPending(false)
    if (!valid) {
      setError(t("That code did not match. Try the latest code."))
      return
    }
    withSource(source, () => actions.setTwoStep(true))
    onClose()
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Set up two-step sign-in")}</DialogTitle>
            <DialogDescription>{t("Scan this QR code with your authenticator app, then enter the six-digit code.")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <img className="size-[132px] shrink-0 rounded-[9px] bg-white ring-1 ring-border" src={AUTHENTICATOR_QR} alt={t("Authenticator setup QR code")} width={132} height={132} />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{t("Manual setup key")}</p>
              <p className="mt-1 font-mono text-xs font-medium" dir="ltr">{DEMO_TOTP_SECRET}</p>
              <Button
                size="sm" className="mt-2"
                onClick={() => void copyText(DEMO_TOTP_SECRET, () => toaster.success(t("Copied")), () => toaster.error(t("Clipboard unavailable")))}
              ><Copy {...icon} />{t("Copy")}</Button>
            </div>
          </div>
          <LabelledField label={t("Verification code")} error={error} hint={DEMO_MODE ? t("Demo code: {code}").replace("{code}", DEMO_CODE) : undefined}>
            <div dir="ltr" className="self-start">
              <OTPInput aria-label={t("Verification code")} value={code} disabled={pending} onValueChange={(value) => { setCode(value); setError("") }} maxLength={6}>
                <OTPInputGroup>{[0, 1, 2].map((index) => <OTPInputSlot key={index} index={index} />)}</OTPInputGroup>
                <OTPInputSeparator />
                <OTPInputGroup>{[3, 4, 5].map((index) => <OTPInputSlot key={index} index={index} />)}</OTPInputGroup>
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
  )
}
