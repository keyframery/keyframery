"use client"

/* The blog's shared parts: its addresses, the status mark and the publish, schedule and unpublish dialogs. */

import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
  DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
} from "@/components/ui/date-picker"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"

import { DAY, iso, NOW, type Post } from "./data"
import type { Message } from "./i18n"
import { useT } from "./i18n"
import { Choice, LabelledField } from "./kit"
import { toaster, useStore } from "./store"
import { fill } from "./team-strings"

export const blogPath = "/team/blog"
export const postPath = (id: string) => `${blogPath}/${encodeURIComponent(id)}`

export const postStatusName: Record<Post["status"], Message> = { draft: "Draft", scheduled: "Scheduled", published: "Published" }
export const postTags = ["Product", "Practice operations", "Release notes", "Guides", "Company"] as const satisfies readonly Message[]

export function PostStatusBadge({ status }: { status: Post["status"] }) {
  const t = useT()
  return <Badge variant={status === "published" ? "success" : status === "scheduled" ? "outline" : "secondary"} className="whitespace-nowrap">{t(postStatusName[status])}</Badge>
}

/** The date that matters for a post: when it went out, when it will, or when it was last edited. */
export const postDate = (post: Post) => post.publishedAt ?? post.scheduledAt ?? post.updatedAt

export const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72)

/** Plain text of a post's HTML body, for counts and the search preview. */
export const plainText = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()

/** Reading time at 220 words a minute, never under one. */
export const readingMinutes = (html: string) => Math.max(1, Math.round(plainText(html).split(" ").filter(Boolean).length / 220))

const hours = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"]

/** Schedule a saved post: a day from tomorrow and a time on the hour (UTC, as every Frontdesk date). */
export function ScheduleDialog({ post, close }: { post: Post; close: () => void }) {
  const { actions } = useStore()
  const t = useT()
  const tomorrow = iso(Math.floor(NOW / DAY) * DAY + DAY).slice(0, 10)
  const [day, setDay] = React.useState<string | null>(post.scheduledAt?.slice(0, 10) ?? tomorrow)
  const [time, setTime] = React.useState(post.scheduledAt?.slice(11, 16) ?? "09:00")
  const [error, setError] = React.useState("")

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const at = day ? Date.parse(`${day}T${time}:00.000Z`) : NaN
    if (!Number.isFinite(at)) return setError(t("Choose a day to publish."))
    if (at <= Math.max(Date.now(), NOW)) return setError(t("Choose a time in the future."))
    try {
      actions.publishPost(post.id, iso(at))
      close()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t("Could not schedule this post."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:440px]">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("Schedule post")}</DialogTitle>
            <DialogDescription>{fill(t("{title} goes live on its own at the time you choose."), { title: post.title })}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <LabelledField label={t("Day")} error={error || null}>
              <DatePicker value={day} min={tomorrow} onValueChange={(value) => { setDay(typeof value === "string" ? value : null); setError("") }}>
                <DatePickerField className="w-full">
                  <DatePickerInput aria-label={t("Day")} />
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
            </LabelledField>
            <LabelledField label={t("Time (UTC)")}>
              <Choice label={t("Time (UTC)")} value={time} onChange={(value) => { setTime(value); setError("") }} options={hours.map((hour) => ({ value: hour, label: hour }))} />
            </LabelledField>
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" data-agent-confirm={`Schedules “${post.title}” to publish on ${day ?? "the chosen day"} at ${time} UTC`}>{t("Schedule")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Take a post down, with a confirm: readers lose it. */
export function UnpublishDialog({ post, open, onOpenChange }: { post: Post; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { actions } = useStore()
  const t = useT()
  const live = post.status === "published"
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{live ? fill(t("Unpublish {title}?"), { title: post.title }) : fill(t("Cancel the schedule for {title}?"), { title: post.title })}</AlertDialogTitle>
          <AlertDialogDescription>{live ? t("Readers can no longer open the post. It goes back to drafts with its text intact.") : t("The post stays a draft and won’t go out.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Keep it")}</AlertDialogClose>
          <AlertDialogClose
            variant="destructive"
            data-agent-confirm={live ? `Unpublishes “${post.title}”` : `Cancels the scheduled publish of “${post.title}”`}
            onClick={() => {
              try {
                actions.unpublishPost(post.id)
              } catch (error) {
                toaster.error(error instanceof Error ? error.message : t("Could not change this post."))
              }
            }}
          >
            {live ? t("Unpublish") : t("Cancel schedule")}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
