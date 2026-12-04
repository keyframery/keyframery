<script setup lang="ts">
import { computed, shallowRef } from "vue"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Textarea } from "@/components/keyframery/textarea"
import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "@/components/keyframery/timeline"
import type { Order } from "../data"
import { day, time } from "../format"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })

const { order } = defineProps<{ order: Order }>()
const { actions } = useStore()
const note = shallowRef("")
const events = computed(() => [...order.events].reverse())
function add() {
  const text = note.value.trim()
  if (!text) return
  actions.addOrderNote(order.number, text)
  note.value = ""
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) add()
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Timeline</CardTitle>
      <CardDescription>Everything that happened to this order, newest first</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-5">
      <div class="flex flex-col gap-2">
        <Textarea
          aria-label="Add a note"
          placeholder="Add a note for the team"
          :value="note"
          @value-change="note = $event"
          @keydown="onKeydown"
          class="min-h-[72px]"
        />
        <div class="flex items-center justify-between gap-3">
          <span class="text-[12px] text-muted-foreground">Only the team sees notes.</span>
          <Button size="sm" :disabled="!note.trim()" @click="add">Add note</Button>
        </div>
      </div>
      <Timeline :aria-label="`Order ${order.number} timeline`">
        <TimelineItem v-for="(event, i) in events" :key="event.id" :status='i === 0 ? "current" : "complete"'>
          <TimelineMarker />
          <TimelineConnector v-if="i < events.length - 1" />
          <TimelineTitle>{{ event.text }}</TimelineTitle>
          <TimelineTime>{{ day(event.at) }}, {{ time(event.at) }}</TimelineTime>
          <TimelineDescription v-if="event.by">{{ event.by }}</TimelineDescription>
        </TimelineItem>
      </Timeline>
    </CardContent>
  </Card>
</template>
