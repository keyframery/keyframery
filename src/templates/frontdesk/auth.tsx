"use client"

import { withSource } from "@ui-sdk/react/observe"
import { ArrowLeft, LockKeyhole, MailCheck } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/ui/otp-input"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input"
import { cn } from "@/lib/utils"

import { currentAgentSource } from "./agent"
import { auth, DEMO_CODE, DEMO_PASSWORD, isEmail, passwordRules } from "./auth-service"
import { demoMember } from "./data"
import { LabelledField, linkLook, PersonAvatar, WorkspaceMark } from "./kit"
import { linkProps, useRouter } from "./router"
import { toaster, useStore } from "./store"

/* ------------------------------------------------------------------ the frame */

export function AuthFrame({ title, description, children, footer }: { title: string; description: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const { state } = useStore()
  return (
    <div className="grid min-h-svh bg-background">
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center gap-2.5">
          <WorkspaceMark size="md" />
          <span className="text-[14px] font-semibold tracking-tight">{state.settings.name}</span>
        </div>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center gap-7 py-12">
          <div className="flex flex-col gap-2">
            <h1 data-page-heading tabIndex={-1} className="text-[26px] leading-tight font-semibold tracking-tight outline-none">
              {title}
            </h1>
            <p className="text-[14px] text-muted-foreground">{description}</p>
          </div>
          {children}
          {footer && <div className="text-[13px] text-muted-foreground">{footer}</div>}
        </div>
        <p className="text-[12px] text-muted-foreground">© 2026 {state.settings.legalName}</p>
      </main>
    </div>
  )
}

function AuthLink({ to, children }: { to: string; children: React.ReactNode }) {
  const router = useRouter()
  return (
    <Button variant="ghost" size="sm" className={cn(linkLook, "font-medium text-foreground")} render={<a {...linkProps(router, to)} />}>
      {children}
    </Button>
  )
}

function Password({ label, value, onChange, autoComplete, error, hint, autoFocusOnArrival }: { label: string; value: string; onChange: (value: string) => void; autoComplete: string; error?: string; hint?: React.ReactNode; autoFocusOnArrival?: boolean }) {
  return (
    <LabelledField label={label} error={error} hint={hint}>
      <PasswordInput autoComplete={autoComplete} value={value} onValueChange={onChange} data-page-autofocus={autoFocusOnArrival ? "" : undefined}>
        <PasswordInputControl aria-label={label} />
        <PasswordInputToggle aria-label={`Show ${label.toLowerCase()}`} />
      </PasswordInput>
    </LabelledField>
  )
}

function Rules({ password }: { password: string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-label="Password rules">
      {passwordRules.map((rule) => {
        const met = rule.test(password)
        return (
          <li key={rule.label} className={cn("flex items-center gap-1.5 transition-colors", met ? "text-foreground" : "text-muted-foreground")}>
            <span aria-hidden className={cn("size-1.5 rounded-full transition-colors", met ? "bg-[oklch(0.62_0.16_150)]" : "bg-muted-foreground/40")} />
            {rule.label}
            <span className="sr-only">{met ? ", done" : ", not yet"}</span>
          </li>
        )
      })}
    </ul>
  )
}

/* ------------------------------------------------------------------ sign in */

export function SignInPage() {
  const { state } = useStore()
  const router = useRouter()
  const [email, setEmail] = React.useState(router.query.get("email") ?? "")
  const [password, setPassword] = React.useState("")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [busy, setBusy] = React.useState(false)
  const { actions } = useStore()

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!isEmail(email)) next.email = "Enter your email, like you@example.com."
    if (!password) next.password = "Enter your password."
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    const source = currentAgentSource()
    const result = await auth.signIn(state, email, password)
    setBusy(false)
    if (!result.ok) return setErrors({ [result.field ?? "password"]: result.error })
    if (result.verification) return router.navigate(`/verify-email?challenge=${result.verification}`)
    if (result.challenge) return router.navigate(`/two-step?challenge=${result.challenge}`)
    withSource(source, () => actions.signIn(result.memberId))
    router.navigate("/")
  }

  return (
    <AuthFrame
      title="Sign in"
      description={`to the ${state.settings.name} admin`}
      footer={
        <>
          New to Larkspur? <AuthLink to="/sign-up">Create an account</AuthLink>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <LabelledField label="Email" error={errors.email}>
          <Input type="email" autoComplete="username" autoFocus data-page-autofocus value={email} onChange={(event) => (setEmail(event.target.value), setErrors({}))} />
        </LabelledField>
        <Password
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(value) => (setPassword(value), setErrors({}))}
          error={errors.password}
        />
        <div className="-mt-1 flex justify-end">
          <AuthLink to={`/forgot-password${isEmail(email) ? `?email=${encodeURIComponent(email)}` : ""}`}>Forgot your password?</AuthLink>
        </div>
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Signs in to ${state.settings.name} as ${email.trim() || "the specified account"}`}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="flex items-center justify-between gap-3 rounded-[12px] bg-muted/70 px-3.5 py-3 text-[12px]">
        <span className="text-muted-foreground">
          Sample login: <span className="font-medium text-foreground">{demoMember.email}</span>, password <span className="font-medium text-foreground">{DEMO_PASSWORD}</span>
        </span>
        <Button size="sm" onClick={() => (setEmail(demoMember.email), setPassword(DEMO_PASSWORD), setErrors({}))}>
          Fill in
        </Button>
      </div>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ two-step code */

export function TwoStepPage() {
  return <CodePage kind="two-step" />
}

export function VerifyPage() {
  return <CodePage kind="verify-email" />
}

function CodePage({ kind }: { kind: "two-step" | "verify-email" }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const challenge = router.query.get("challenge") ?? ""
  const preview = !challenge && state.session?.memberId === demoMember.id && !state.session.locked
  const member = preview ? demoMember : auth.challengeMember(state, challenge, kind)
  const emailCode = kind === "verify-email"
  const [code, setCode] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [resendIn, setResendIn] = React.useState(30)
  React.useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn((n) => n - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const check = async (value: string) => {
    if (!member || value.length < 6 || busy) return
    if (preview) {
      if (value === DEMO_CODE) router.navigate("/")
      else setError("That code isn't right. Check it and try again.")
      return
    }
    setBusy(true)
    const source = currentAgentSource()
    const result = await auth.verifyCode(state, challenge, value, kind)
    setBusy(false)
    if (!result.ok) return (setError(result.error), setCode(""))
    withSource(source, () => emailCode ? actions.verifyEmail(result.memberId) : actions.signIn(result.memberId))
    router.navigate("/")
  }

  if (!member)
    return (
      <AuthFrame title="This sign-in has expired" description="Start again with your email and password.">
        <Button variant="primary" size="lg" render={<a {...linkProps(router, "/sign-in")} />}>
          Back to sign in
        </Button>
      </AuthFrame>
    )

  return (
    <AuthFrame
      title={emailCode ? "Verify your email" : "Enter your code"}
      description={
        <>
          {emailCode ? "Enter the six-digit code sent to" : "Open your authenticator app for the six-digit code for"}{" "}
          <bdi className="font-medium text-foreground">{member.email}</bdi>.
        </>
      }
      footer={
        <AuthLink to="/sign-in">
          <ArrowLeft {...{ size: 14, strokeWidth: 1.75, "aria-hidden": true }} className="rtl:-scale-x-100" /> Use a different account
        </AuthLink>
      }
    >
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void check(code)
        }}
      >
        <LabelledField label="Code" error={error}>
          <OTPInput data-agent-confirm={`Verifies the sign-in for ${member.name}`} maxLength={6} value={code} autoFocus data-page-autofocus onValueChange={(value) => (setCode(value), setError(null))} dir="ltr" aria-label="Six-digit code">
            <OTPInputGroup>
              <OTPInputSlot index={0} />
              <OTPInputSlot index={1} />
              <OTPInputSlot index={2} />
            </OTPInputGroup>
            <OTPInputSeparator />
            <OTPInputGroup>
              <OTPInputSlot index={3} />
              <OTPInputSlot index={4} />
              <OTPInputSlot index={5} />
            </OTPInputGroup>
          </OTPInput>
        </LabelledField>
        <Button variant="primary" size="lg" type="submit" disabled={busy || code.length < 6} className="w-full" data-agent-confirm={`Verifies the sign-in for ${member.name}`}>
          {busy ? "Checking…" : "Verify"}
        </Button>
      </form>
      <div className="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
        <span>
          Sample code: <span className="font-medium text-foreground">{DEMO_CODE}</span>
        </span>
        <Button
          size="sm"
          variant="ghost"
          disabled={resendIn > 0}
          data-agent-confirm={`Requests a new sample code for ${member.name}`}
          onClick={async () => {
            if (!preview) {
              const result = await auth.resendCode(state, challenge, kind)
              if (!result.ok) return setError(result.error)
            }
            setResendIn(30)
            toaster.success("A new code is on its way", { description: "Use the sample code on this screen." })
          }}
        >
          {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
        </Button>
      </div>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ sign up */

export function SignUpPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const [form, setForm] = React.useState({ name: "", email: "", password: "" })
  const [agreed, setAgreed] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [busy, setBusy] = React.useState(false)
  const set = (key: keyof typeof form, value: string) => (setForm((f) => ({ ...f, [key]: value })), setErrors((e) => ({ ...e, [key]: "" })))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Enter your name."
    if (!isEmail(form.email)) next.email = "Enter your email, like you@example.com."
    const failed = passwordRules.find((rule) => !rule.test(form.password))
    if (failed) next.password = `Your password needs ${failed.label.toLowerCase()}.`
    if (!agreed) next.terms = "Agree to the terms to continue."
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    const email = form.email.trim().toLowerCase()
    const source = currentAgentSource()
    const result = await auth.register(state, email)
    setBusy(false)
    if (!result.ok) return setErrors({ [result.field ?? "email"]: result.error })
    const member = withSource(source, () => actions.registerMember({ name: form.name.trim(), email, password: form.password }))
    router.navigate(`/verify-email?challenge=${auth.issueVerification(member.id)}`)
  }

  return (
    <AuthFrame
      title="Create your account"
      description="Manage scheduling, customer relationships and billing for your clinics."
      footer={
        <>
          Already have an account? <AuthLink to="/sign-in">Sign in</AuthLink>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <LabelledField label="Your name" error={errors.name}>
          <Input autoComplete="name" autoFocus data-page-autofocus value={form.name} onChange={(event) => set("name", event.target.value)} />
        </LabelledField>
        <LabelledField label="Work email" error={errors.email}>
          <Input type="email" autoComplete="email" value={form.email} onChange={(event) => set("email", event.target.value)} />
        </LabelledField>
        <div className="flex flex-col gap-2">
          <Password label="Password" autoComplete="new-password" value={form.password} onChange={(value) => set("password", value)} error={errors.password} />
          <Rules password={form.password} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-2.5 text-[13px]">
            <Checkbox checked={agreed} onCheckedChange={(next) => (setAgreed(next === true), setErrors((e) => ({ ...e, terms: "" })))} className="mt-0.5" />
            <span className="text-muted-foreground">I agree to the terms of service and the privacy policy.</span>
          </label>
          {errors.terms && <p className="text-[12px] text-destructive">{errors.terms}</p>}
        </div>
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Creates a Larkspur account for ${form.name.trim() || form.email.trim()}`}>
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ forgot and reset */

export function ForgotPasswordPage() {
  const router = useRouter()
  const { state } = useStore()
  const [email, setEmail] = React.useState(router.query.get("email") ?? "")
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [sent, setSent] = React.useState<{ token?: string } | null>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isEmail(email)) return setError("Enter your email, like you@example.com.")
    setBusy(true)
    const result = await auth.requestReset(state, email)
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setSent({ token: result.token })
  }

  if (sent)
    return (
      <AuthFrame
        title="Check your email"
        description={
          <>
            If there's an account for <span className="font-medium text-foreground">{email.trim()}</span>, a link to reset the password is on its way. It works for one hour.
          </>
        }
        footer={<AuthLink to="/sign-in">Back to sign in</AuthLink>}
      >
        {sent.token && <div className="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
          <MailCheck size={18} strokeWidth={1.75} aria-hidden className="mt-0.5 shrink-0 text-muted-foreground" />
          <span className="flex flex-col gap-2">
            <span className="text-muted-foreground">This sample workspace has no real email. Open the link the email would hold:</span>
            <Button size="sm" className="self-start" render={<a {...linkProps(router, `/reset-password?token=${sent.token}`)} />}>
              Open the reset link
            </Button>
          </span>
        </div>}
        <Button variant="ghost" onClick={() => setSent(null)}>
          Use a different email
        </Button>
      </AuthFrame>
    )

  return (
    <AuthFrame title="Reset your password" description="Enter the email you sign in with and we'll send you a link." footer={<AuthLink to="/sign-in">Back to sign in</AuthLink>}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <LabelledField label="Email" error={error}>
          <Input type="email" autoComplete="username" autoFocus data-page-autofocus value={email} onChange={(event) => (setEmail(event.target.value), setError(null))} />
        </LabelledField>
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Requests a sample password reset link for ${email.trim()}`}>
          {busy ? "Sending…" : "Send the link"}
        </Button>
      </form>
    </AuthFrame>
  )
}

export function ResetPasswordPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const token = router.query.get("token") ?? ""
  const email = auth.challengeMember(state, token, "reset")?.email ?? ""
  const [password, setPassword] = React.useState("")
  const [confirm, setConfirm] = React.useState("")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [busy, setBusy] = React.useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    const failed = passwordRules.find((rule) => !rule.test(password))
    if (failed) next.password = `Your password needs ${failed.label.toLowerCase()}.`
    if (confirm !== password) next.confirm = "The two passwords don't match."
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    const source = currentAgentSource()
    const result = await auth.resetPassword(state, token)
    setBusy(false)
    if (!result.ok) return setErrors({ password: result.error })
    withSource(source, () => actions.setPassword(result.email, password))
    toaster.success("Password changed", { description: "Sign in with your new password." })
    router.navigate(`/sign-in?email=${encodeURIComponent(email)}`)
  }

  if (!email)
    return (
      <AuthFrame title="This link doesn't work" description="It may be incomplete or too old. Ask for a new one." footer={<AuthLink to="/sign-in">Back to sign in</AuthLink>}>
        <Button variant="primary" size="lg" render={<a {...linkProps(router, "/forgot-password")} />}>
          Send a new link
        </Button>
      </AuthFrame>
    )

  return (
    <AuthFrame title="Choose a new password" description={email ? `For ${email}.` : "For your account."} footer={<AuthLink to="/sign-in">Back to sign in</AuthLink>}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Password autoFocusOnArrival label="New password" autoComplete="new-password" value={password} onChange={(value) => (setPassword(value), setErrors({}))} error={errors.password} />
          <Rules password={password} />
        </div>
        <Password label="Repeat the password" autoComplete="new-password" value={confirm} onChange={(value) => (setConfirm(value), setErrors({}))} error={errors.confirm} />
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Resets the password for ${email || "the specified account"}`}>
          {busy ? "Saving…" : "Save and sign in"}
        </Button>
      </form>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ locked and signed out */

export function LockScreenPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const member = state.team.find((person) => person.id === state.session?.memberId)
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState<string>()
  const [busy, setBusy] = React.useState(false)

  if (!member) return <SignedOutPage />

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!password) return setError("Enter your password.")
    if (busy) return
    setBusy(true)
    const source = currentAgentSource()
    const result = state.session?.locked
      ? await auth.unlock(state, password)
      : await auth.signIn(state, member.email, password)
    setBusy(false)
    if (!result.ok) return setError(result.error)
    if (state.session?.locked) withSource(source, () => actions.unlockSession())
    if (router.path === "/lock-screen") router.navigate("/")
  }

  return (
    <AuthFrame title="Unlock your session" description="Enter your password to continue where you left off."
      footer={<Button size="sm" variant="ghost" className={linkLook} data-agent-confirm={`Signs ${member.name} out of Larkspur`} onClick={() => {
        actions.signOut()
        router.navigate("/sign-in")
      }}>Use a different account</Button>}>
      <div className="flex items-center gap-3 text-[13px]">
        <PersonAvatar person={member} size="md" />
        <div className="min-w-0">
          <div className="font-medium">{member.name}</div>
          <bdi className="block truncate text-muted-foreground">{member.email}</bdi>
        </div>
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Password label="Password" autoComplete="current-password" value={password} onChange={(value) => (setPassword(value), setError(undefined))} error={error} autoFocusOnArrival />
        <Button type="submit" variant="primary" size="lg" disabled={busy} data-agent-confirm={`Unlocks the session for ${member.name}`}>
          <LockKeyhole aria-hidden size={16} strokeWidth={1.75} />
          {busy ? "Unlocking…" : "Unlock"}
        </Button>
      </form>
    </AuthFrame>
  )
}

export function SignedOutPage() {
  const router = useRouter()
  return (
    <AuthFrame title="You're signed out" description="Your workspace will be ready when you return.">
      <Button size="lg" variant="primary" render={<a {...linkProps(router, "/sign-in")} />}>
        Sign in again
      </Button>
    </AuthFrame>
  )
}
