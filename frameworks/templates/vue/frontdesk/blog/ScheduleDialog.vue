<script setup lang="ts">
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import { DAY, iso, NOW, type Post } from "../data"
import { time as localTime } from "../format"
import { useLanguage, useT } from "../i18n"
import { Choice, FrontdeskDatePicker, LabelledField } from "../kit"
import { useStore } from "../store"
import { fill } from "../team-strings"

const props = defineProps<{ post: Post }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const t = useT()
const language = useLanguage()
const hours = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"]
const tomorrow = iso(Math.floor(NOW / DAY) * DAY + DAY).slice(0, 10)
const day = ref<string | null>(props.post.scheduledAt?.slice(0, 10) ?? tomorrow)
const time = ref(props.post.scheduledAt?.slice(11, 16) ?? "09:00")
const error = ref("")

function submit() {
  const at = day.value ? Date.parse(`${day.value}T${time.value}:00.000Z`) : NaN
  if (!Number.isFinite(at)) { error.value = t("Choose a day to publish."); return }
  if (at <= Math.max(Date.now(), NOW)) { error.value = t("Choose a time in the future."); return }
  try {
    actions.publishPost(props.post.id, iso(at))
    emit("close")
  } catch (problem) {
    error.value = problem instanceof Error ? problem.message : t("Could not schedule this post.")
  }
}
</script>

<template>
  <Dialog :open="true" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:440px]">
      <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Schedule post") }}</DialogTitle>
          <DialogDescription>{{ fill(t("{title} goes live on its own at the time you choose."), { title: post.title }) }}</DialogDescription>
        </DialogHeader>
        <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <LabelledField :label="t('Day')" :error="error || null">
            <FrontdeskDatePicker :label="t('Day')" :value="day" :min="tomorrow" @change="(value) => { day = value; error = '' }" />
          </LabelledField>
          <LabelledField :label="t('Time (UTC)')">
            <Choice :label="t('Time (UTC)')" :value="time" :options="hours.map((hour) => ({ value: hour, label: localTime(`1970-01-01T${hour}:00Z`, language) }))"
              @change="(value) => { time = value; error = '' }" />
          </LabelledField>
        </div>
        <DialogFooter>
          <DialogClose variant="ghost">{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :data-agent-confirm="`Schedules “${post.title}” to publish on ${day ?? 'the chosen day'} at ${time} UTC`">{{ t("Schedule") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
