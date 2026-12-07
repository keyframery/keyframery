<script setup lang="ts">
import { ArrowUp, X } from "@lucide/vue"
import { computed, mergeProps, reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Textarea } from "@/components/keyframery/textarea"

import type { Ticket } from "../data"
import { icon } from "../kit"
import { usePeopleT } from "../people-strings"
import { useStore } from "../store"
import { statusLabels } from "./ticket-values"

const { ticket } = defineProps<{ ticket: Ticket }>()
const { state, actions } = useStore()
const t = usePeopleT()
const mode = ref<"reply" | "note">("reply")
const drafts = reactive({ reply: "", note: "" })
const macroStatus = ref<Ticket["status"] | null>(null)
const draft = computed(() => drafts[mode.value])
const internal = computed(() => mode.value === "note")
const status = computed(() => !internal.value && macroStatus.value !== ticket.status ? macroStatus.value : null)

function chooseMode(value: unknown) {
  if (value === "reply" || value === "note") mode.value = value
}
function applyMacro(reply: (typeof state.savedReplies)[number]) {
  const current = draft.value.trim()
  drafts.reply = current ? current + "\n\n" + reply.body : reply.body
  macroStatus.value = reply.status ?? null
}
function submit() {
  if (!draft.value.trim()) return
  actions.replyToTicket(ticket.id, draft.value.trim(), { internal: internal.value, status: status.value ?? undefined })
  drafts[mode.value] = ""
  if (!internal.value) macroStatus.value = null
}
</script>

<template>
  <form class="space-y-3 border-t border-border p-[var(--card-padding,1.25rem)]" @submit.prevent="submit">
    <SegmentedControl :aria-label="t('Message type')" :value="mode" @value-change="chooseMode">
      <SegmentedControlItem value="reply">{{ t("Reply") }}</SegmentedControlItem>
      <SegmentedControlItem value="note">{{ t("Internal note") }}</SegmentedControlItem>
    </SegmentedControl>
    <Textarea :aria-label="internal ? t('Internal note') : t('Reply to requester')" class="min-h-24" :placeholder="internal ? t('Add a note visible to your team…') : t('Reply to the requester…')" :value="draft" @input="drafts[mode] = ($event.target as HTMLTextAreaElement).value" />
    <div class="flex flex-wrap items-center gap-2">
      <Menu v-if="!internal && state.savedReplies.length > 0">
          <MenuTrigger><template #render="{ props, children }"><Button v-bind="mergeProps(props, { 'type': 'button' })"><component :is="children" /></Button></template>{{ t("Macros") }}</MenuTrigger>
          <MenuContent align="start" class="max-w-80">
            <MenuItem v-for="reply in state.savedReplies" :key="reply.id" :value="reply.id" class="h-auto py-1.5" @click="applyMacro(reply)">
                <span class="flex min-w-0 flex-col">
                  <span>{{ reply.title }}</span>
                  <span class="text-xs text-muted-foreground">
                    {{ reply.status ? t("Inserts the reply and sets {status}", { status: t(statusLabels[reply.status]) }) : t("Inserts the reply") }}
                  </span>
                </span>
              </MenuItem>
          </MenuContent>
        </Menu>
      <span v-if="status" class="inline-flex h-7 items-center gap-1 rounded-full bg-muted ps-3 pe-1 text-xs">
          {{ t("Then set status to {status}", { status: t(statusLabels[status]) }) }}
          <Button type="button" variant="ghost" size="icon" class="size-5 rounded-full" :aria-label="t('Keep the current status')" @click="macroStatus = null">
            <X v-bind="icon" class="size-3" />
          </Button>
        </span>
      <Button type="submit" variant="primary" class="ms-auto" :disabled="!draft.trim()" :data-agent-confirm="internal
        ? `Adds an internal note to ticket #${ticket.number}: “${draft.trim()}”`
        : `Sends a reply to the requester on ticket #${ticket.number}${status ? ` and sets it to ${statusLabels[status]}` : ''}: “${draft.trim()}”`">
        <ArrowUp v-if="!internal" v-bind="icon" />{{ internal ? t("Add note") : t("Send reply") }}
      </Button>
    </div>
  </form>
</template>
