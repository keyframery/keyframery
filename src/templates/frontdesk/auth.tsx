"use client"

import { withSource } from "@ui-sdk/react/observe"
import { ArrowLeft, CalendarDays, Columns2, LockKeyhole, MailCheck, Square } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/ui/otp-input"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input"
import { cn } from "@/lib/utils"

import { currentAgentSource } from "./agent"
import { auth, checkPassword, checkSecondFactor, DEMO_CODE, DEMO_MODE, DEMO_PASSWORD, isEmail, passwordRules } from "./auth-service"
import { demoMember } from "./data"
import { useT } from "./i18n"
import { icon, LabelledField, linkLook, PersonAvatar, WorkspaceMark } from "./kit"
import { linkProps, resolve, useRouter } from "./router"
import { SeatLimitError, toaster, useStore } from "./store"

/* ------------------------------------------------------------------ the frame */

/** Preserve the split preview across links and form redirects. */
export function authAddress(router: ReturnType<typeof useRouter>, to: string) {
  if (router.query.get("variant") !== "split") return to
  const [path, search = ""] = to.split("?")
  const params = new URLSearchParams(search)
  params.set("variant", "split")
  return `${path}?${params}`
}

function authDestination(router: ReturnType<typeof useRouter>) {
  const next = router.query.get("next")
  if (!next?.startsWith("/") || next.startsWith("//") || /[\\\t\r\n]/.test(next)) return "/"
  const match = resolve(router.routes, next.split("?")[0])
  return match && match.route.layout !== "bare" ? next : "/"
}

export function AuthFrame({ title, description, children, footer, layouts = false }: {
  title: string
  description: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  layouts?: boolean
}) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const split = layouts && router.query.get("variant") === "split"
  return (
    <div className={cn("grid min-h-svh bg-background", split && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]")} data-auth-variant={split ? "split" : "centered"}>
      <main className="flex min-w-0 flex-col px-6 py-8 sm:px-10">
        <header className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <WorkspaceMark size="md" />
            <span className="text-[14px] font-semibold tracking-tight">{state.settings.name}</span>
          </div>
          {layouts && (
            <Button variant="ghost" size="sm" className="hidden lg:inline-flex" onClick={() => router.setQuery({ variant: split ? null : "split" })}>
              {split ? <Square {...icon} /> : <Columns2 {...icon} />}
              {split ? t("Centered view") : t("Split view")}
            </Button>
          )}
        </header>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center gap-6 py-10 sm:gap-7 sm:py-12">
          <div className="flex flex-col gap-2">
            <h1 data-page-heading tabIndex={-1} className="text-[26px] leading-tight font-semibold tracking-tight outline-none">{title}</h1>
            <div className="text-[14px] text-muted-foreground">{description}</div>
          </div>
          {children}
          {footer && <div className="text-[13px] text-muted-foreground">{footer}</div>}
        </div>
        <p className="text-[12px] text-muted-foreground"><bdi dir="ltr">© 2026 {state.settings.legalName}</bdi></p>
      </main>
      {split && <SchedulePreview />}
    </div>
  )
}

const sampleSchedule = [
  { time: "09:00", title: "Calendar setup", clinic: "Willowmead Health", status: "Confirmed" },
  { time: "10:15", title: "Team onboarding", clinic: "Briarstone Clinic", status: "Confirmed" },
  { time: "11:30", title: "Reminders review", clinic: "Pinewell Family Care", status: "Awaiting reply" },
] as const

function SchedulePreview() {
  const t = useT()
  return (
    <aside aria-label={t("Sample workspace")} className="hidden items-center justify-center border-s border-border bg-muted/60 px-8 py-12 lg:flex xl:px-14 dark:bg-card">
      <div className="flex w-full max-w-[436px] flex-col gap-4">
        <p className="text-[12px] font-medium text-muted-foreground">{t("Larkspur workspace preview")}</p>
        <Card className="gap-0 [--card-face:var(--background)] [--card-padding:1.25rem]">
          <CardHeader className="flex items-center gap-3 pb-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_oklab,var(--chart-1)_12%,var(--background))] text-[color:var(--chart-1)]">
              <CalendarDays {...icon} />
            </span>
            <div className="min-w-0">
              <CardTitle>{t("Clinic onboarding")}</CardTitle>
              <CardDescription>{t("Monday, December 7")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y border-y">
              {sampleSchedule.map((event) => (
                <li key={event.time} className="grid grid-cols-[3.15rem_minmax(0,1fr)_auto] items-center gap-2 py-3.5">
                  <span className="text-[12px] text-muted-foreground tabular-nums"><bdi>{event.time}</bdi></span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-[13px] font-medium">{event.title}</span>
                    <span className="truncate text-[12px] text-muted-foreground">{event.clinic}</span>
                  </div>
                  <Badge variant={event.status === "Confirmed" ? "success" : "secondary"}>{t(event.status)}</Badge>
                </li>
              ))}
            </ul>
            <p className="pt-4 text-[12px] text-muted-foreground">{t("Up next: December clinic rollouts")}</p>
          </CardContent>
        </Card>
      </div>
    </aside>
  )
}

function AuthLink({ to, children }: { to: string; children: React.ReactNode }) {
  const router = useRouter()
  return (
    <Button variant="ghost" size="sm" className={cn(linkLook, "font-medium text-foreground")} render={<a {...linkProps(router, authAddress(router, to))} />}>
      {children}
    </Button>
  )
}

function SocialSignIn() {
  const t = useT()
  const demoNotice = () => toaster.info(t("Use the sample email and password for this preview."))
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("Sign-in providers")}>
      <Button onClick={demoNotice} aria-label={t("Continue with Google")}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.87h5.38a4.62 4.62 0 0 1-2 3.03v2.52h3.24c1.9-1.75 2.98-4.33 2.98-7.37ZM12 22c2.7 0 4.96-.9 6.62-2.4l-3.24-2.52A6.02 6.02 0 0 1 12 18.04a6 6 0 0 1-5.63-4.11H3.03v2.59A10 10 0 0 0 12 22ZM6.37 13.93a6 6 0 0 1 0-3.86V7.48H3.03a10 10 0 0 0 0 9.04l3.34-2.59ZM12 5.96c1.47 0 2.79.51 3.82 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.97 5.48l3.34 2.59A6 6 0 0 1 12 5.96Z" />
        </svg>
        Google
      </Button>
      <Button onClick={demoNotice} aria-label={t("Continue with GitHub")}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 .75C5.79.75.75 5.79.75 12c0 5 3.23 9.24 7.7 10.73.56.1.76-.24.76-.54v-2.09c-3.13.68-3.8-1.35-3.8-1.35-.51-1.3-1.25-1.64-1.25-1.64-1.03-.7.08-.69.08-.69 1.14.08 1.73 1.17 1.73 1.17 1.01 1.72 2.64 1.22 3.28.93.1-.73.4-1.23.72-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.45-2.23 1.17-3.02-.11-.29-.5-1.43.11-2.98 0 0 .95-.3 3.09 1.15a10.73 10.73 0 0 1 5.63 0c2.14-1.45 3.08-1.15 3.08-1.15.62 1.55.23 2.69.11 2.98a4.35 4.35 0 0 1 1.16 3.02c0 4.32-2.63 5.27-5.15 5.55.41.35.77 1.03.77 2.08v3.11c0 .3.2.65.77.54A11.26 11.26 0 0 0 23.25 12C23.25 5.79 18.21.75 12 .75Z" />
        </svg>
        GitHub
      </Button>
    </div>
  )
}

function Password({ label, value, onChange, autoComplete, error, hint, autoFocusOnArrival }: { label: string; value: string; onChange: (value: string) => void; autoComplete: string; error?: string; hint?: React.ReactNode; autoFocusOnArrival?: boolean }) {
  const t = useT()
  return (
    <LabelledField label={label} error={error} hint={hint}>
      <PasswordInput autoComplete={autoComplete} dir="ltr" value={value} onValueChange={onChange} data-page-autofocus={autoFocusOnArrival ? "" : undefined}>
        <PasswordInputControl aria-label={label} />
        <PasswordInputToggle aria-label={t("Show or hide password")} />
      </PasswordInput>
    </LabelledField>
  )
}

function Rules({ password }: { password: string }) {
  const t = useT()
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-label={t("Password rules")}>
      {passwordRules.map((rule) => {
        const met = rule.test(password)
        return (
          <li key={rule.label} className={cn("flex items-center gap-1.5 transition-colors", met ? "text-foreground" : "text-muted-foreground")}>
            <span aria-hidden className={cn("size-1.5 rounded-full transition-colors", met ? "bg-[oklch(0.62_0.16_150)]" : "bg-muted-foreground/40")} />
            {t(rule.label)}
            <span className="sr-only">{met ? t(", done") : t(", not yet")}</span>
          </li>
        )
      })}
    </ul>
  )
}

/* ------------------------------------------------------------------ sign in */

export function SignInPage() {
  const t = useT()
  const { state, actions } = useStore()
  const router = useRouter()
  const [email, setEmail] = React.useState(router.query.get("email") ?? "")
  const [password, setPassword] = React.useState("")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [busy, setBusy] = React.useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (!isEmail(email)) next.email = t("Enter your email, like you@example.com.")
    if (!password) next.password = t("Enter your password.")
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    const source = currentAgentSource()
    const result = await auth.signIn(state, email, password)
    setBusy(false)
    if (!result.ok) return setErrors({ [result.field ?? "password"]: t(result.error) })
    const destination = authDestination(router)
    const returnTo = destination === "/" ? "" : `&next=${encodeURIComponent(destination)}`
    if (result.verification) return router.navigate(authAddress(router, `/verify-email?challenge=${result.verification}${returnTo}`))
    if (result.challenge) return router.navigate(authAddress(router, `/two-step?challenge=${result.challenge}${returnTo}`))
    withSource(source, () => actions.signIn(result.memberId))
    router.navigate(destination)
  }

  return (
    <AuthFrame
      layouts
      title={t("Sign in")}
      description={t("to the {workspace} workspace").replace("{workspace}", () => state.settings.name)}
      footer={
        <>
          {t("New to Larkspur?")} <AuthLink to="/sign-up">{t("Create an account")}</AuthLink>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <LabelledField label={t("Email")} error={errors.email}>
          <Input type="email" autoComplete="username" dir="ltr" autoFocus data-page-autofocus value={email} onChange={(event) => (setEmail(event.target.value), setErrors({}))} />
        </LabelledField>
        <Password
          label={t("Password")}
          autoComplete="current-password"
          value={password}
          onChange={(value) => (setPassword(value), setErrors({}))}
          error={errors.password}
        />
        <div className="-mt-1 flex justify-end">
          <AuthLink to={`/forgot-password${isEmail(email) ? `?email=${encodeURIComponent(email)}` : ""}`}>{t("Forgot your password?")}</AuthLink>
        </div>
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Signs in to ${state.settings.name} as ${email.trim() || "the specified account"}`}>
          {busy ? t("Signing in…") : t("Sign in")}
        </Button>
      </form>
      {DEMO_MODE && <div className="flex items-center justify-between gap-3 rounded-[12px] bg-muted/70 px-3.5 py-3 text-[12px]">
        <span className="text-muted-foreground">
          {t("Sample login")} · <bdi className="font-medium text-foreground">{demoMember.email}</bdi><br />{t("Password")} · <bdi className="font-medium text-foreground">{DEMO_PASSWORD}</bdi>
        </span>
        <Button size="sm" onClick={() => (setEmail(demoMember.email), setPassword(DEMO_PASSWORD), setErrors({}))}>
          {t("Fill in")}
        </Button>
      </div>}
      <SocialSignIn />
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
  const t = useT()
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
  const [resending, setResending] = React.useState(false)
  React.useEffect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => setResendIn((n) => n - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendIn])

  const check = async (value: string) => {
    if (!member || value.length < 6 || busy) return
    if (preview) {
      const valid = emailCode ? DEMO_MODE && value === DEMO_CODE : await checkSecondFactor(value)
      if (valid) router.navigate(authDestination(router))
      else setError(t("That code isn't right. Check it and try again."))
      return
    }
    setBusy(true)
    const source = currentAgentSource()
    const result = await auth.verifyCode(state, challenge, value, kind)
    setBusy(false)
    if (!result.ok) return (setError(t(result.error)), setCode(""))
    withSource(source, () => emailCode ? actions.verifyEmail(result.memberId) : actions.signIn(result.memberId))
    router.navigate(authDestination(router))
  }

  if (!member)
    return (
      <AuthFrame layouts title={t(emailCode ? "This verification has expired" : "This sign-in has expired")} description={error ?? t("Start again with your email and password.")}>
        <Button variant="primary" size="lg" render={<a {...linkProps(router, authAddress(router, "/sign-in"))} />}>
          {t("Back to sign in")}
        </Button>
      </AuthFrame>
    )

  return (
    <AuthFrame
      layouts
      title={emailCode ? t("Verify your email") : t("Enter your code")}
      description={
        <>
          {emailCode ? t("Enter the six-digit code sent to") : t("Enter the six-digit code from your authenticator app for")}{" "}
          <bdi className="font-medium text-foreground">{member.email}</bdi>.
        </>
      }
      footer={
        <AuthLink to="/sign-in">
          <ArrowLeft {...icon} size={14} className="rtl:-scale-x-100" /> {t("Use a different account")}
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
        <LabelledField label={t("Code")} error={error}>
          <OTPInput data-agent-confirm={`Verifies the sign-in for ${member.name}`} maxLength={6} pattern="digits" inputMode="numeric" value={code} autoComplete="one-time-code" autoFocus data-page-autofocus onValueChange={(value) => (setCode(value), setError(null))} dir="ltr" aria-label={t("Six-digit code")}>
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
          {busy ? t("Checking…") : t("Verify")}
        </Button>
      </form>
      <div className="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
        {DEMO_MODE && <span>
          {t("Sample code:")}{" "}<bdi className="font-medium text-foreground">{DEMO_CODE}</bdi>
        </span>}
        <Button
          size="sm"
          variant="ghost"
          disabled={resendIn > 0 || resending}
          data-agent-confirm={`Requests a new sample code for ${member.name}`}
          onClick={async () => {
            if (!preview) {
              setResending(true)
              const result = await auth.resendCode(state, challenge, kind)
              setResending(false)
              if (!result.ok) return setError(t(result.error))
            }
            setResendIn(30)
            toaster.success(t("A new code is on its way"), { description: t("Use the sample code on this screen.") })
          }}
        >
          {resendIn > 0 ? t("Resend in {seconds}s").replace("{seconds}", String(resendIn)) : t("Resend code")}
        </Button>
      </div>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ sign up */

export function SignUpPage() {
  const t = useT()
  const { state, actions } = useStore()
  const router = useRouter()
  const [form, setForm] = React.useState({ name: "", email: "", password: "" })
  const [agreed, setAgreed] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [busy, setBusy] = React.useState(false)
  const set = (key: keyof typeof form, value: string) => (setForm((f) => ({ ...f, [key]: value })), setErrors((e) => ({ ...e, [key]: "", form: "" })))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = t("Enter your name.")
    if (!isEmail(form.email)) next.email = t("Enter your email, like you@example.com.")
    const failed = passwordRules.find((rule) => !rule.test(form.password))
    if (failed) next.password = t("Your password doesn't meet the requirements below.")
    if (!agreed) next.terms = t("Agree to the terms to continue.")
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    const email = form.email.trim().toLowerCase()
    const source = currentAgentSource()
    const result = await auth.register(state, email)
    setBusy(false)
    if (!result.ok) return setErrors({ [result.field ?? "email"]: t(result.error) })
    try {
      const member = withSource(source, () => actions.registerMember({ name: form.name.trim(), email, password: form.password }))
      router.navigate(authAddress(router, `/verify-email?challenge=${auth.issueVerification(member.id)}`))
    } catch (error) {
      if (!(error instanceof Error)) throw error
      setErrors({ form: error instanceof SeatLimitError ? t("This workspace is full. Ask an admin for a seat.") : error.message })
    }
  }

  return (
    <AuthFrame
      layouts
      title={t("Create your account")}
      description={t("Manage scheduling, customer relationships and billing for your clinics.")}
      footer={
        <>
          {t("Already have an account?")} <AuthLink to="/sign-in">{t("Sign in")}</AuthLink>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <LabelledField label={t("Your name")} error={errors.name}>
          <Input autoComplete="name" autoFocus data-page-autofocus value={form.name} onChange={(event) => set("name", event.target.value)} />
        </LabelledField>
        <LabelledField label={t("Work email")} error={errors.email}>
          <Input type="email" autoComplete="email" dir="ltr" value={form.email} onChange={(event) => set("email", event.target.value)} />
        </LabelledField>
        <div className="flex flex-col gap-2">
          <Password label={t("Password")} autoComplete="new-password" value={form.password} onChange={(value) => set("password", value)} error={errors.password} />
          <Rules password={form.password} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-2.5 text-[13px]">
            <Checkbox checked={agreed} onCheckedChange={(next) => (setAgreed(next === true), setErrors((e) => ({ ...e, terms: "" })))} className="mt-0.5" />
            <span className="text-muted-foreground">{t("I agree to the workspace terms.")}</span>
          </label>
          {errors.terms && <p role="alert" className="text-[12px] text-destructive">{errors.terms}</p>}
          <AuthLink to="/terms?from=sign-up">{t("Read the workspace terms")}</AuthLink>
        </div>
        {errors.form && <p role="alert" className="text-[12px] text-destructive">{errors.form}</p>}
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Creates a Larkspur account for ${form.name.trim() || form.email.trim()}`}>
          {busy ? t("Creating your account…") : t("Create account")}
        </Button>
      </form>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ forgot and reset */

export function ForgotPasswordPage() {
  const t = useT()
  const router = useRouter()
  const { state } = useStore()
  const [email, setEmail] = React.useState(router.query.get("email") ?? "")
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [sent, setSent] = React.useState<{ token?: string } | null>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (!isEmail(email)) return setError(t("Enter your email, like you@example.com."))
    setBusy(true)
    const result = await auth.requestReset(state, email)
    setBusy(false)
    if (!result.ok) return setError(t(result.error))
    setSent({ token: result.token })
  }

  if (sent)
    return (
      <AuthFrame
        layouts
        title={t("Check your email")}
        description={
          <>
            {t("If an account exists for this email, a reset link is on its way. It works for one hour.")}<br />
            <bdi className="font-medium text-foreground">{email.trim()}</bdi>
          </>
        }
        footer={<AuthLink to="/sign-in">{t("Back to sign in")}</AuthLink>}
      >
        {/* Demo aid: this reveals whether an account exists. Remove it when sending real email. */}
        {sent.token && (
          <div className="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
            <MailCheck size={18} strokeWidth={1.75} aria-hidden className="mt-0.5 shrink-0 text-muted-foreground" />
            <span className="flex flex-col gap-2">
              <span className="text-muted-foreground">{t("Open the sample link to continue without email.")}</span>
              <Button size="sm" className="self-start" render={<a {...linkProps(router, authAddress(router, `/reset-password?token=${sent.token}`))} />}>
                {t("Open the reset link")}
              </Button>
            </span>
          </div>
        )}
        <Button variant="ghost" onClick={() => setSent(null)}>
          {t("Use a different email")}
        </Button>
      </AuthFrame>
    )

  return (
    <AuthFrame layouts title={t("Reset your password")} description={t("Enter the email you sign in with and we'll send you a link.")} footer={<AuthLink to="/sign-in">{t("Back to sign in")}</AuthLink>}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <LabelledField label={t("Email")} error={error}>
          <Input type="email" autoComplete="username" dir="ltr" autoFocus data-page-autofocus value={email} onChange={(event) => (setEmail(event.target.value), setError(null))} />
        </LabelledField>
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Requests a sample password reset link for ${email.trim()}`}>
          {busy ? t("Sending…") : t("Send the link")}
        </Button>
      </form>
    </AuthFrame>
  )
}

export function ResetPasswordPage() {
  const t = useT()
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
    if (busy) return
    const next: Record<string, string> = {}
    const failed = passwordRules.find((rule) => !rule.test(password))
    if (failed) next.password = t("Your password doesn't meet the requirements below.")
    if (confirm !== password) next.confirm = t("The two passwords don't match.")
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    const source = currentAgentSource()
    const result = await auth.resetPassword(state, token)
    setBusy(false)
    if (!result.ok) return setErrors({ password: t(result.error) })
    withSource(source, () => actions.setPassword(result.email, password))
    toaster.success(t("Password changed"), { description: t("Sign in with your new password.") })
    router.navigate(authAddress(router, `/sign-in?email=${encodeURIComponent(email)}`))
  }

  if (!email)
    return (
      <AuthFrame layouts title={t("This link doesn't work")} description={t("It may be incomplete or too old. Ask for a new one.")} footer={<AuthLink to="/sign-in">{t("Back to sign in")}</AuthLink>}>
        <Button variant="primary" size="lg" render={<a {...linkProps(router, authAddress(router, "/forgot-password"))} />}>
          {t("Send a new link")}
        </Button>
      </AuthFrame>
    )

  return (
    <AuthFrame layouts title={t("Choose a new password")} description={<>{t("For your account")} · <bdi>{email}</bdi></>} footer={<AuthLink to="/sign-in">{t("Back to sign in")}</AuthLink>}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Password autoFocusOnArrival label={t("New password")} autoComplete="new-password" value={password} onChange={(value) => (setPassword(value), setErrors({}))} error={errors.password} />
          <Rules password={password} />
        </div>
        <Password label={t("Repeat the password")} autoComplete="new-password" value={confirm} onChange={(value) => (setConfirm(value), setErrors({}))} error={errors.confirm} />
        <Button variant="primary" size="lg" type="submit" disabled={busy} className="w-full" data-agent-confirm={`Resets the password for ${email || "the specified account"}`}>
          {busy ? t("Saving…") : t("Save and sign in")}
        </Button>
      </form>
    </AuthFrame>
  )
}

/* ------------------------------------------------------------------ locked and signed out */

export function LockScreenPage() {
  const t = useT()
  const { state, actions } = useStore()
  const router = useRouter()
  const member = state.team.find((person) => person.id === state.session?.memberId)
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState<string>()
  const [busy, setBusy] = React.useState(false)

  if (!member) return <SignedOutPage />

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!password) return setError(t("Enter your password."))
    if (busy) return
    setBusy(true)
    const source = currentAgentSource()
    const result = state.session?.locked
      ? await auth.unlock(state, password)
      : { ok: checkPassword(state, member.email, password), error: "That password doesn't match this account." } as const
    setBusy(false)
    if (!result.ok && result.error) return setError(t(result.error))
    if (state.session?.locked) withSource(source, () => actions.unlockSession())
    if (router.path === "/lock-screen") {
      router.navigate(authDestination(router), { replace: true })
    }
  }

  return (
    <AuthFrame layouts title={t("Unlock your session")} description={t("Enter your password to continue where you left off.")}
      footer={<Button size="sm" variant="ghost" className={linkLook} data-agent-confirm={`Signs ${member.name} out of Larkspur`} onClick={() => {
        actions.signOut()
        router.navigate(authAddress(router, "/sign-in"))
      }}>{t("Use a different account")}</Button>}>
      <div className="flex items-center gap-3 text-[13px]">
        <PersonAvatar person={member} size="md" />
        <div className="min-w-0">
          <div className="font-medium">{member.name}</div>
          <bdi className="block truncate text-muted-foreground">{member.email}</bdi>
        </div>
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Password label={t("Password")} autoComplete="current-password" value={password} onChange={(value) => (setPassword(value), setError(undefined))} error={error} autoFocusOnArrival
          hint={DEMO_MODE && member.id === demoMember.id && !state.passwords[member.email] ? <>{t("Sample password")} · <bdi>{DEMO_PASSWORD}</bdi></> : undefined} />
        <Button type="submit" variant="primary" size="lg" disabled={busy} data-agent-confirm={`Unlocks the session for ${member.name}`}>
          <LockKeyhole aria-hidden size={16} strokeWidth={1.75} />
          {busy ? t("Unlocking…") : t("Unlock")}
        </Button>
      </form>
    </AuthFrame>
  )
}

export function SignedOutPage() {
  const t = useT()
  const router = useRouter()
  return (
    <AuthFrame layouts title={t("You're signed out")} description={t("Your workspace will be ready when you return.")}>
      <Button size="lg" variant="primary" render={<a {...linkProps(router, authAddress(router, "/sign-in"))} />}>
        {t("Sign in again")}
      </Button>
    </AuthFrame>
  )
}
