"use client"

import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { fill } from "./crm-strings"
import { today, typedDay } from "./crm-values"
import { useT, type Language } from "./i18n"

/* ------------------------------------------------------------------ close dates */

/** Why a close date can't be saved, or `undefined`. `input` is the date field: the picker refuses typed text before
    `min`, so a typed past date reads as invalid there and gets the past-date message here. */
export function closeDateError(day: string | null, input?: HTMLInputElement | null, language?: Language) {
  if (input && !input.checkValidity()) {
    const typed = typedDay(input.value, language)
    return typed && typed < today() ? "Choose today or a later date." as const : "Enter a valid expected close date." as const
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
