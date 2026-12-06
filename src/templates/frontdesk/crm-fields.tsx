"use client"

import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
  DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
} from "@/components/ui/date-picker"

import { fill } from "./crm-strings"
import { iso, NOW } from "./data"
import { useT } from "./i18n"

export function CrmDatePicker({ label, value, onChange, min }: {
  label: string
  value: string | null
  onChange: (value: string | null) => void
  /** The earliest day people can pick, as `YYYY-MM-DD`. */
  min?: string
}) {
  return (
    <DatePicker value={value} min={min} onValueChange={(date) => onChange(typeof date === "string" ? date : null)}>
      <DatePickerField className="w-full">
        <DatePickerInput aria-label={label} />
        <DatePickerTrigger />
      </DatePickerField>
      <DatePickerContent>
        <CalendarHeader>
          <CalendarPrevious />
          <CalendarHeading />
          <CalendarNext />
        </CalendarHeader>
        <CalendarGrid />
      </DatePickerContent>
    </DatePicker>
  )
}

/* ------------------------------------------------------------------ deal amounts and close dates
   The create-deal wizard and lead conversion share these, so a deal reads the same whichever way it was made. */

/** Today in the sample clock (or later, once the real clock passes it), as `YYYY-MM-DD`. */
export const today = () => iso(Math.max(Date.now(), NOW)).slice(0, 10)

/** Every expected close date is stored at the same time of day. */
export const closeDateAt = (day: string) => `${day}T09:00:00.000Z`

export const amountError = "Enter a positive amount with up to two decimal places."

/** Whole cents from a typed USD amount ("1250", "1250.5", ".75"), or `null` when it isn't a positive amount. */
export function usdCents(text: string): number | null {
  const value = text.trim()
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null
  const [whole, fraction = ""] = value.split(".")
  const cents = Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0"))
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null
}

/** Why a close date can't be saved, or `undefined`. `input` is the date field: the picker refuses typed text before
    `min`, so a typed past date reads as invalid there and gets the past-date message here. */
export function closeDateError(day: string | null, input?: HTMLInputElement | null) {
  if (input && !input.checkValidity()) {
    const typed = new Date(input.value)
    const typedDay = Number.isNaN(typed.getTime()) ? null
      : `${typed.getFullYear()}-${String(typed.getMonth() + 1).padStart(2, "0")}-${String(typed.getDate()).padStart(2, "0")}`
    return typedDay && typedDay < today() ? "Choose today or a later date." as const : "Enter a valid expected close date." as const
  }
  if (!day) return "Choose an expected close date." as const
  if (day < today()) return "Choose today or a later date." as const
  return undefined
}

/* ------------------------------------------------------------------ deleting a record */

/** Asks before a CRM record is deleted. `name` is the record's name; open while it is set. */
export function CrmDeleteDialog({ name, description, onConfirm, onClose }: {
  name: string | null
  description: string
  onConfirm: () => void
  onClose: () => void
}) {
  const t = useT()
  // Keep the name on screen while the dialog closes.
  const [shown, setShown] = React.useState(name)
  if (name !== null && name !== shown) setShown(name)
  return (
    <AlertDialog open={name !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{fill(t("Delete {name}?"), { name: shown ?? "" })}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Keep")}</AlertDialogClose>
          <AlertDialogClose variant="destructive" data-agent-confirm={`Deletes ${shown ?? ""}`} onClick={onConfirm}>
            {t("Delete")}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
