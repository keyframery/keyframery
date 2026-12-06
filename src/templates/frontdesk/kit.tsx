"use client"

/* Shared page headers, fields, links and downloads. */

import { ArrowLeft } from "lucide-react"
import * as React from "react"

import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectItems, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

import type { Member } from "./data"
import { count, initials } from "./format"
import { useLanguage, useListAnnouncement } from "./i18n"
import { linkProps, useRouter } from "./router"

export const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

/* ------------------------------------------------------------------ the page header */

/** A page's title row: an optional way back, the heading (focused after a navigation), a line under it and the page's actions. */
export function PageHeader({
  title,
  description,
  actions,
  back,
  badges,
  lead,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  back?: { to: string; label: string }
  badges?: React.ReactNode
  /** Sits before the title, outside the heading: a customer's avatar. Its text would otherwise be read as part of the page's name. */
  lead?: React.ReactNode
}) {
  const router = useRouter()
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 items-start gap-3">
        {back && router.canOpen(back.to) && (
          <Button variant="ghost" size="icon" aria-label={back.label} className="shrink-0 rtl:-scale-x-100" render={<a {...linkProps(router, back.to)} />}>
            <ArrowLeft {...icon} />
          </Button>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {lead}
            <h1 data-page-heading tabIndex={-1} className="text-[24px] leading-8 font-semibold tracking-tight outline-none">
              {title}
            </h1>
            {badges}
          </div>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** The page's vertical rhythm, which follows the density setting. */
export const pageStack = "flex flex-col gap-[var(--fd-section)] [--segmented-control-height:1.5rem] [--tabs-height:1.75rem]"

/* ------------------------------------------------------------------ fields */

/** A label, a control, an optional hint and an error that shows while `error` is set. */
export function LabelledField({
  label,
  hint,
  error,
  children,
  className,
  name,
}: {
  label: React.ReactNode
  hint?: React.ReactNode
  error?: string | null
  children: React.ReactNode
  className?: string
  name?: string
}) {
  return (
    <Field name={name} invalid={!!error} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <FieldLabel>{label}</FieldLabel>
      {children}
      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  )
}

export type Option = { value: string; label: string; disabled?: boolean; confirm?: string }

/** A select whose options come from data. `label` names the trigger for people and for agents. */
export function Choice({
  label,
  value,
  onChange,
  options,
  className,
  disabled,
  placeholder,
}: {
  label: string
  value: string | null
  onChange: (value: string) => void
  options: Option[]
  className?: string
  disabled?: boolean
  placeholder?: string
}) {
  const announcement = useListAnnouncement()
  return (
    <Select announcement={announcement} items={options} value={value} disabled={disabled} onValueChange={(next) => typeof next === "string" && onChange(next)}>
      <SelectTrigger aria-label={label} className={cn("w-full", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.some((option) => option.confirm) ? options.map((option) => (
          <SelectItem key={option.value} value={option.value} label={option.label} disabled={option.disabled} data-agent-confirm={option.confirm}>
            <SelectItemText>{option.label}</SelectItemText>
            <SelectItemIndicator />
          </SelectItem>
        )) : <SelectItems items={options} />}
      </SelectContent>
    </Select>
  )
}

/** Larkspur's calendar mark, shared by the workspace switcher and standalone pages. */
export function WorkspaceMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center bg-[#18483f] text-[#e5f7ef] ring-1 ring-black/10 dark:ring-white/15", size === "sm" ? "size-6 rounded-[7px]" : "size-8 rounded-[9px]")}>
      <svg viewBox="0 0 20 20" width={size === "sm" ? 14 : 18} height={size === "sm" ? 14 : 18} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="14" height="12" rx="2" />
        <path d="M6.5 3v4m7-4v4M3 9h14m-9.5 4 1.5 1.5 3.5-3.5" />
      </svg>
    </span>
  )
}

const avatarAccents = ["#278775", "#4879b9", "#a0607c", "#ae732f", "#6766a0", "#508045"]

function avatarAccent(id: string) {
  let hash = 2166136261
  for (const character of id) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619)
  return avatarAccents[((hash ^ (hash >>> 16)) >>> 0) % avatarAccents.length]
}

export function PersonAvatar({ person, size = "sm" }: { person: { id?: string; name: string; avatar?: string } | undefined; size?: "sm" | "md" | "lg" }) {
  const color = person ? avatarAccent(person.id || person.name) : undefined
  return (
    <Avatar size={size}
      style={color ? { "--fd-avatar-accent": color } as React.CSSProperties : undefined}
      className={color && "[--avatar-face:color-mix(in_oklab,var(--fd-avatar-accent)_17%,var(--card))] [--avatar-ink:color-mix(in_oklab,var(--fd-avatar-accent)_55%,var(--foreground))] dark:[--avatar-face:color-mix(in_oklab,var(--fd-avatar-accent)_25%,var(--card))] dark:[--avatar-ink:color-mix(in_oklab,var(--fd-avatar-accent)_40%,var(--foreground))]"}>
      {person?.avatar && <AvatarImage src={person.avatar} alt="" />}
      <AvatarFallback>{initials(person?.name ?? "")}</AvatarFallback>
    </Avatar>
  )
}

export function PeopleStack({ people, className, limit = 3 }: {
  people: readonly (Pick<Member, "id" | "name" | "avatar"> | undefined)[]; className?: string; limit?: number
}) {
  const language = useLanguage()
  const members = people.filter((person) => person !== undefined)
  if (!members.length) return null
  const names = members.map(({ name }) => name).join(", ")
  const extra = members.length - limit
  return (
    <AvatarGroup role="img" aria-label={names} title={names}
      className={cn("shrink-0 [--avatar-ring:var(--card)] [--avatar-overlap:-0.25rem] rtl:[&>*:not(:first-child)]:ml-0 rtl:[&>*:not(:first-child)]:-mr-1", className)}>
      {members.slice(0, limit).map((member) => <PersonAvatar key={member.id} person={member} />)}
      {extra > 0 && <AvatarGroupCount size="sm"><bdi>+{count(extra, language)}</bdi></AvatarGroupCount>}
    </AvatarGroup>
  )
}

/** How a text link looks: the words only, no surface at rest or on hover, an underline under the pointer.
    (A control gets a surface; a link doesn't.) The button's sheen is a background image, so it goes too:
    left on, it draws a faint grey chip behind every contact name and ticket number. */
export const linkLook =
  "h-auto rounded-[4px] bg-none! px-0 py-0.5 font-semibold shadow-none! dark:bg-none! dark:shadow-none! not-data-disabled:hover:bg-transparent! not-data-disabled:active:bg-transparent! hover:underline underline-offset-4 decoration-foreground/30 focus-visible:ring-offset-1"

/** A link inside Frontdesk drawn as text, such as a ticket number or contact name. */
export function InlineLink({ to, children, className, label }: { to: string; children: React.ReactNode; className?: string; label?: string }) {
  const router = useRouter()
  if (!router.canOpen(to)) return <span className={className}>{children}</span>
  return (
    <Button variant="ghost" size="sm" aria-label={label} className={cn(linkLook, "justify-start", className)} render={<a {...linkProps(router, to)} />}>
      {children}
    </Button>
  )
}

/** Downloads text as a file in the browser. */
export function downloadText(name: string, text: string, type = "text/csv") {
  /* A byte order mark so spreadsheet apps read localized Frontdesk data as UTF-8. */
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: `${type};charset=utf-8` }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const csvCell = (value: string | number) => {
  const text = String(value)
  /* Text that a spreadsheet could read as a formula gets a leading apostrophe. Numbers can't be formulas,
     so a negative amount (as a number or as plain digits) stays a number. */
  const plainNumber = /^-?\d+(\.\d+)?$/.test(text)
  const safe = typeof value === "string" && !plainNumber && /^[\t\r]|^\s*[=+@-]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
