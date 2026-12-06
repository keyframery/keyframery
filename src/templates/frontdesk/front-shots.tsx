"use client"

/* Product shots for the public pages: Larkspur's own screens, drawn with the same tokens and parts as the
   workspace, simplified to what each section is about. They are pictures, so each one is inert and hidden from
   assistive technology; the figure's caption says what it shows. Faux titles are spans, never headings. */

import { Bell, CalendarCheck, Check, ChevronDown, CircleCheck, ClipboardCheck, Clock3, Globe, MapPin, Plus } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

import { count, fill, time } from "./format"
import { useLanguage, useT, type Language, type Message } from "./i18n"
import { PersonAvatar } from "./kit"

const glyph = { size: 14, strokeWidth: 1.75, "aria-hidden": true } as const

/** The accent's teal, with a fallback for the first server render (before the accent attribute lands). */
const brandColor = "var(--fd-swatch, oklch(.56 .11 177))"
const grid = "grid grid-cols-[2.75rem_repeat(2,minmax(0,1fr))] @min-[32rem]/shot:grid-cols-[3rem_repeat(3,minmax(0,1fr))]"

export function Shot({ caption, className, children }: { caption: string; className?: string; children: ReactNode }) {
  return (
    <figure className={cn("relative m-0 min-w-0", className)}>
      <figcaption className="sr-only">{caption}</figcaption>
      <div inert aria-hidden className="select-none">{children}</div>
    </figure>
  )
}

/* ------------------------------------------------------------------ the day view (hero) */

type Visit = { start: number; minutes: number; patient: string; kind: Message; status?: "in" | "confirmed" | "reminded" | "online" }
type Column = { name: string; role: Message; tint: string; visits: Visit[] }

const columns: Column[] = [
  { name: "Dr. Ana Ruiz", role: "Family medicine", tint: "oklch(.62 .1 177)", visits: [
    { start: 8 * 60, minutes: 30, patient: "Lena Moreau", kind: "Annual check-up", status: "in" },
    { start: 9 * 60, minutes: 45, patient: "Tomás Vidal", kind: "New patient consult", status: "online" },
    { start: 10 * 60 + 15, minutes: 30, patient: "Hana Sato", kind: "Follow-up", status: "confirmed" },
    { start: 11 * 60, minutes: 30, patient: "Ruth Adler", kind: "Follow-up" },
  ] },
  { name: "Dr. Omar Haddad", role: "Pediatrics", tint: "oklch(.62 .12 250)", visits: [
    { start: 8 * 60 + 30, minutes: 30, patient: "Noor Aziz", kind: "Vaccination", status: "in" },
    { start: 9 * 60 + 30, minutes: 45, patient: "Eli Park", kind: "Well-child visit", status: "reminded" },
    { start: 10 * 60 + 45, minutes: 30, patient: "Maya Brooks", kind: "Follow-up", status: "confirmed" },
  ] },
  { name: "Priya Nair", role: "Physiotherapy", tint: "oklch(.7 .12 70)", visits: [
    { start: 8 * 60, minutes: 60, patient: "Sam Okafor", kind: "Physio session", status: "in" },
    { start: 9 * 60 + 15, minutes: 60, patient: "Grace Liu", kind: "Physio session", status: "confirmed" },
    { start: 11 * 60, minutes: 60, patient: "Daniel Roy", kind: "Physio session", status: "reminded" },
  ] },
]

const first = 8 * 60
const hours = [8, 9, 10, 11]
const hourHeight = 76
const now = 9 * 60 + 20
const clock = (minutes: number, language: Language) => time(Date.UTC(2026, 11, 8, 0, minutes), language)

const statusLabel: Record<NonNullable<Visit["status"]>, Message> = {
  in: "Checked in", confirmed: "Confirmed", reminded: "Reminder sent", online: "Booked online",
}

export function DayViewShot() {
  const t = useT()
  const language = useLanguage()
  return (
    <Shot className="@container/shot" caption={t("Larkspur's day view: three clinicians' appointments for Tuesday morning, with check-ins, confirmations and an online booking.")}>
      <div className="relative">
        <div className="overflow-hidden rounded-[16px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(0_0_0/0.22)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.04),0_24px_48px_-24px_rgb(0_0_0/0.8)]">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2.5 sm:gap-3 sm:px-4">
            <span className="hidden h-8 shrink-0 items-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[12px] font-medium @min-[32rem]/shot:inline-flex">
              <MapPin {...glyph} className="text-muted-foreground" />{t("Northside Clinic")}<ChevronDown {...glyph} className="text-muted-foreground" />
            </span>
            <span className="min-w-0 truncate text-[13px] font-semibold tracking-tight">{t("Tuesday, December 8")}</span>
            <span className="ms-auto hidden h-8 items-center rounded-[9px] bg-muted p-0.5 text-[12px] font-medium @min-[42rem]/shot:inline-flex">
              <span className="rounded-[7px] bg-background px-2.5 py-1 shadow-[0_1px_2px_rgb(0_0_0/0.1)]">{t("Day")}</span>
              <span className="px-2.5 py-1 text-muted-foreground">{t("Week")}</span>
              <span className="px-2.5 py-1 text-muted-foreground">{t("Month")}</span>
            </span>
            <span className="ms-auto inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-primary px-2.5 text-[12px] shrink-0 font-medium text-primary-foreground @min-[42rem]/shot:ms-0 sm:px-3 sm:text-[13px]">
              <Plus {...glyph} />{t("New appointment")}
            </span>
          </div>
          <div className={grid}>
            <div className="border-b border-border" />
            {columns.map((column, index) => (
              <div key={column.name} className={cn("flex min-w-0 items-center gap-2 border-s border-b border-border px-2.5 py-2.5 sm:px-3", index === 2 && "hidden @min-[32rem]/shot:flex")}>
                <PersonAvatar person={{ name: column.name.replace(/^Dr\. /, "") }} />
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-semibold sm:text-[13px]">{column.name}</span>
                  <span className="block truncate text-[11px] text-muted-foreground sm:text-[12px]">{t(column.role)}</span>
                </span>
              </div>
            ))}
          </div>
          <div className={cn(grid, "relative h-[228px] @min-[32rem]/shot:h-[304px]")}>
            <div className="relative">
              {hours.map((hour, index) => (
                <span key={hour} className={cn("absolute end-2 text-[11px] text-muted-foreground tabular-nums", index === hours.length - 1 && "@max-[32rem]/shot:hidden")} style={{ top: index * hourHeight + 6 }} dir="ltr">{clock(hour * 60, language)}</span>
              ))}
            </div>
            {columns.map((column, index) => (
              <div key={column.name} className={cn("relative border-s border-border", index === 2 && "hidden @min-[32rem]/shot:block")}
                style={{ backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${hourHeight - 1}px, var(--border) ${hourHeight - 1}px ${hourHeight}px)` }}>
                {column.visits.map((visit) => <VisitBlock key={visit.patient} visit={visit} tint={column.tint} />)}
              </div>
            ))}
            <div className="pointer-events-none absolute inset-x-0 z-[1] flex items-center" style={{ top: ((now - first) / 60) * hourHeight - 4 }}>
              <span className="ms-[2.5rem] size-2 shrink-0 rounded-full @min-[32rem]/shot:ms-[2.75rem]" style={{ background: brandColor }} />
              <span className="h-px flex-1" style={{ background: brandColor }} />
            </div>
          </div>
        </div>
        <BookingToast />
      </div>
    </Shot>
  )
}

function VisitBlock({ visit, tint }: { visit: Visit; tint: string }) {
  const t = useT()
  const language = useLanguage()
  const top = ((visit.start - first) / 60) * hourHeight + 3
  const height = (visit.minutes / 60) * hourHeight - 6
  const style = { top, height, "--tint": tint } as CSSProperties
  return (
    <div className={cn("absolute inset-x-1.5 z-[2] flex flex-col gap-0.5 overflow-hidden rounded-[8px] border-s-[3px] border-[color:var(--tint)] bg-[color-mix(in_oklab,var(--tint)_11%,var(--card))] px-2 py-1.5 sm:inset-x-2",
      visit.start + visit.minutes > 11 * 60 && "@max-[32rem]/shot:hidden")} style={style}>
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate text-[12px] leading-4 font-semibold">{visit.patient}</span>
        {visit.status === "in" && <CircleCheck size={12} strokeWidth={2} aria-hidden className="shrink-0 text-[color:var(--tint)]" />}
      </span>
      {height > 30 && (
        <span className="truncate text-[11px] leading-4 text-muted-foreground">
          <bdi dir="ltr">{clock(visit.start, language)}</bdi> · {t(visit.kind)}
        </span>
      )}
      {height > 54 && visit.status && visit.status !== "in" && (
        <span className="mt-auto truncate text-[11px] leading-4 font-medium text-[color:color-mix(in_oklab,var(--tint)_70%,var(--foreground))]">{t(statusLabel[visit.status])}</span>
      )}
    </div>
  )
}

function BookingToast() {
  const t = useT()
  return (
    <div className="absolute end-4 -bottom-5 z-[3] hidden w-[16rem] rounded-[14px] border border-border bg-popover p-3.5 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.28)] @min-[32rem]/shot:block dark:shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_16px_40px_-12px_rgb(0_0_0/0.8)]">
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-[color-mix(in_oklab,var(--fd-swatch,oklch(.56_.11_177))_14%,transparent)] text-[color:var(--fd-swatch,oklch(.56_.11_177))]">
          <Globe {...glyph} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold">{t("New online booking")}</span>
            <span className="text-[11px] text-muted-foreground">{t("now")}</span>
          </span>
          <span className="mt-0.5 block text-[12px] leading-[1.45] text-muted-foreground">
            {t("Tomás Vidal booked a new patient consult with Dr. Ana Ruiz at 9:00.")}
          </span>
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ feature pieces */

const panel = "rounded-[14px] border border-border bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-4"

export function BookingShot() {
  const t = useT()
  const language = t.language
  const services: [Message, number, boolean][] = [["New patient consult", 45, true], ["Follow-up", 20, false], ["Physio session", 60, false]]
  const days: [Message, number][] = [["Mon", 7], ["Tue", 8], ["Wed", 9], ["Thu", 10], ["Fri", 11]]
  const slots = [8 * 60 + 15, 9 * 60, 9 * 60 + 45, 10 * 60 + 30, 13 * 60 + 15, 14 * 60]
  return (
    <Shot caption={t("Larkspur's booking page: a patient picks a visit type, a day and a time.")}>
      <div className={cn(panel, "flex flex-col gap-3.5")}>
        <div className="grid gap-1.5">
          {services.map(([name, minutes, selected]) => (
            <span key={name} className={cn("flex items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-[13px]",
              selected ? "border-foreground/70 bg-background font-medium" : "border-border text-muted-foreground")}>
              <span className="flex items-center gap-2 truncate">
                <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", selected ? "border-foreground bg-foreground text-background" : "border-border")}>
                  {selected && <Check size={10} strokeWidth={3} aria-hidden />}
                </span>
                {t(name)}
              </span>
              <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{fill(t("{count} min"), { count: count(minutes, language) })}</span>
            </span>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {days.map(([name, day]) => (
            <span key={day} className={cn("flex flex-col items-center rounded-[10px] py-1.5", day === 8 ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
              <span className={cn("text-[11px]", day === 8 ? "opacity-80" : "text-muted-foreground")}>{t(name)}</span>
              <span className="text-[14px] font-semibold tabular-nums">{count(day, language)}</span>
            </span>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {slots.map((slot) => (
            <span key={slot} dir="ltr" className={cn("rounded-[9px] border py-1.5 text-center text-[12px] font-medium tabular-nums",
              slot === 9 * 60 ? "border-[color:var(--fd-swatch,oklch(.56_.11_177))] bg-[color-mix(in_oklab,var(--fd-swatch,oklch(.56_.11_177))_12%,var(--card))] text-foreground" : "border-border")}>
              {clock(slot, language).replace(/^[0٠]/, "")}
            </span>
          ))}
        </div>
      </div>
    </Shot>
  )
}

export function ReminderShot() {
  const t = useT()
  const steps: { Icon: typeof Bell; label: Message; detail: Message; done: boolean }[] = [
    { Icon: CalendarCheck, label: "Booked online", detail: "Dec 2 · 14:08", done: true },
    { Icon: Bell, label: "Reminder sent", detail: "Dec 7 · 9:00, a day before", done: true },
    { Icon: CircleCheck, label: "Confirmed by the patient", detail: "Dec 7 · 9:12, replied Yes", done: true },
    { Icon: Clock3, label: "Checked in", detail: "Expected at 8:55", done: false },
  ]
  return (
    <Shot caption={t("An appointment's history in Larkspur: booked online, reminded a day before and confirmed by the patient.")}>
      <div className={cn(panel, "flex flex-col gap-3")}>
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold">Tomás Vidal</span>
            <span className="block truncate text-[12px] text-muted-foreground">{t("New patient consult")} · <bdi dir="ltr">{clock(9 * 60, t.language).replace(/^[0٠]/, "")}</bdi></span>
          </span>
          <Badge variant="success" className="shrink-0">{t("Confirmed")}</Badge>
        </div>
        <ol className="flex flex-col">
          {steps.map(({ Icon, label, detail, done }, index) => (
            <li key={label} className="relative flex gap-3 pb-3 last:pb-0">
              {index < steps.length - 1 && <span className="absolute start-[13px] top-7 bottom-1 w-px bg-border" />}
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border", done ? "border-transparent bg-muted text-foreground" : "border-dashed border-border text-muted-foreground")}>
                <Icon {...glyph} />
              </span>
              <span className="min-w-0 pt-0.5">
                <span className={cn("block text-[13px] font-medium", !done && "text-muted-foreground")}>{t(label)}</span>
                <span className="block text-[12px] text-muted-foreground">{t(detail)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Shot>
  )
}

export function IntakeShot() {
  const t = useT()
  const items: [Message, boolean][] = [["Contact details", true], ["Insurance card", true], ["Medical history", true], ["Consent form", false]]
  return (
    <Shot caption={t("A patient's intake checklist in Larkspur, three of four forms complete before the visit.")}>
      <div className={cn(panel, "flex flex-col gap-3")}>
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2 text-[13px] font-semibold"><ClipboardCheck {...glyph} className="shrink-0 text-muted-foreground" />{t("Intake before the visit")}</span>
          <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{fill(t("{done} of {total}"), { done: count(3, t.language), total: count(items.length, t.language) })}</span>
        </div>
        <span className="h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full w-3/4 rounded-full bg-[color:var(--fd-swatch,oklch(.56_.11_177))]" /></span>
        <ul className="grid gap-1.5">
          {items.map(([label, done]) => (
            <li key={label} className="flex items-center justify-between gap-3 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px]">
              <span className="flex items-center gap-2">
                {done ? <CircleCheck {...glyph} className="text-[color:var(--fd-swatch,oklch(.56_.11_177))]" /> : <span className="size-3.5 rounded-full border border-dashed border-muted-foreground/60" />}
                {t(label)}
              </span>
              {!done && <Badge variant="outline">{t("Waiting")}</Badge>}
            </li>
          ))}
        </ul>
      </div>
    </Shot>
  )
}

export function LocationsShot() {
  const t = useT()
  const sites: [Message, number, number][] = [["Northside Clinic", 22, 24], ["Riverside Clinic", 15, 20], ["Eastgate Clinic", 9, 16]]
  return (
    <Shot caption={t("Today's bookings at three clinic locations, side by side in Larkspur.")}>
      <div className={cn(panel, "flex flex-col gap-3")}>
        <span className="flex items-center justify-between gap-3 text-[13px] font-semibold">
          {t("Today across locations")}
          <span className="text-[12px] font-normal text-muted-foreground">{t("Booked")}</span>
        </span>
        <ul className="grid gap-3">
          {sites.map(([name, booked, total]) => (
            <li key={name} className="grid gap-1.5">
              <span className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="flex items-center gap-2"><MapPin {...glyph} className="text-muted-foreground" />{t(name)}</span>
                <span className="text-[12px] text-muted-foreground tabular-nums" dir="ltr">{count(booked, t.language)} / {count(total, t.language)}</span>
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-foreground/75" style={{ width: `${(booked / total) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Shot>
  )
}
