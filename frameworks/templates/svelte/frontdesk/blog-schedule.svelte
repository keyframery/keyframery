<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import {
    CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
    DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
  } from "$lib/components/keyframery/date-picker"
  import {
    Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  } from "$lib/components/keyframery/dialog"

  import { DAY, iso, NOW, type Post } from "./data"
  import { useLanguage, useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"
  import { fill } from "./team-strings"

  let { post, close }: { post: Post; close: () => void } = $props()
  const { actions } = useStore()
  const t = useT()
  const language = useLanguage()
  const tomorrow = iso(Math.floor(NOW / DAY) * DAY + DAY).slice(0, 10)
  const hours = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"]
  let day = $state<string | null>(untrack(() => post.scheduledAt?.slice(0, 10) ?? tomorrow))
  let time = $state(untrack(() => post.scheduledAt?.slice(11, 16) ?? "09:00"))
  let error = $state("")
  let open = $state(true)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const at = day ? Date.parse(`${day}T${time}:00.000Z`) : NaN
    if (!Number.isFinite(at)) {
      error = t("Choose a day to publish.")
      return
    }
    if (at <= Math.max(Date.now(), NOW)) {
      error = t("Choose a time in the future.")
      return
    }
    try {
      actions.publishPost(post.id, iso(at))
      open = false
    } catch (problem) {
      error = problem instanceof Error ? problem.message : t("Could not schedule this post.")
    }
  }
</script>

<Dialog {open} onOpenChange={(next) => { open = next }} onOpenChangeComplete={(next) => { if (!next) close() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:440px]">
    <form novalidate onsubmit={submit} class="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t("Schedule post")}</DialogTitle>
        <DialogDescription>{fill(t("{title} goes live on its own at the time you choose."), { title: post.title })}</DialogDescription>
      </DialogHeader>
      <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <LabelledField label={t("Day")} error={error || null}>
          <DatePicker locale={language()} value={day} min={tomorrow} onValueChange={(value) => { day = typeof value === "string" ? value : null; error = "" }}>
            <DatePickerField class="w-full">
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
          <Choice label={t("Time (UTC)")} value={time} onChange={(value) => { time = value; error = "" }} options={hours.map((hour) => ({ value: hour, label: hour }))} />
        </LabelledField>
      </div>
      <DialogFooter>
        <DialogClose>
          {#snippet render({ props })}<Button {...props} variant="ghost">{t("Cancel")}</Button>{/snippet}
        </DialogClose>
        <Button type="submit" variant="primary" data-agent-confirm={`Schedules “${post.title}” to publish on ${day ?? "the chosen day"} at ${time} UTC`}>{t("Schedule")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
