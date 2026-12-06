"use client"

import type { ReactNode } from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

import { useT } from "./i18n"

/** A settings form saves one draft through one store action. */
export function FormCard({ title, description, dirty, confirm, onSave, onReset, children, saveLabel }: {
  title: string
  description?: string
  dirty: boolean
  confirm: string
  onSave: () => void
  onReset?: () => void
  children: ReactNode
  saveLabel?: string
}) {
  const t = useT()
  return (
    <Card>
      <form noValidate onSubmit={(event) => { event.preventDefault(); if (dirty) onSave() }} className="flex flex-col gap-[inherit]">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
        <CardFooter className="justify-end gap-2 border-t border-border pt-4">
          {onReset && <Button type="button" variant="ghost" disabled={!dirty} onClick={onReset}>{t("Discard")}</Button>}
          <Button variant="primary" type="submit" disabled={!dirty} data-agent-confirm={confirm}>{saveLabel ?? t("Save")}</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

type Removal = { title: string; description: string; label: string; confirm: string; run: () => void }

/** Confirms a removal in the app and gives the agent bridge the same confirmation text. */
export function RemovalDialog({ removal, onClose }: { removal: Removal | null; onClose: () => void }) {
  const t = useT()
  return (
    <AlertDialog open={!!removal} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{removal?.title}</AlertDialogTitle>
          <AlertDialogDescription>{removal?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <AlertDialogClose variant="destructive" data-agent-confirm={removal?.confirm} onClick={removal?.run}>
            {removal?.label}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export async function copyText(value: string, onSuccess: () => void, onFailure: () => void) {
  try {
    await navigator.clipboard.writeText(value)
    onSuccess()
  } catch {
    onFailure()
  }
}
