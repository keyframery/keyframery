<script setup lang="ts">
import { CircleCheck, FileImage, GitMerge, RotateCcw } from "@lucide/vue"
import { computed, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "@/components/keyframery/attachment"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Ticket } from "../data"
import { count, when } from "../format"
import { useLanguage } from "../i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "../kit"
import { peopleTextOrSelf, usePeopleT } from "../people-strings"
import { useRouter } from "../router"
import { can, useStore } from "../store"
import MergeTicketDialog from "./MergeTicketDialog.vue"
import Priority from "./Priority.vue"
import TicketComposer from "./TicketComposer.vue"
import TicketSla from "./TicketSla.vue"
import TicketStatus from "./TicketStatus.vue"
import { channelLabels, options, path, priorityLabels, statusLabels, useSlaClock } from "./ticket-values"

const { ticket } = defineProps<{ ticket: Ticket }>()
const readerLanguage = useLanguage()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const now = useSlaClock()
const requester = computed(() => state.contacts.find((person) => person.id === ticket.contactId))
const company = computed(() => state.companies.find((entry) => entry.id === ticket.companyId))
const assignee = computed(() => state.team.find((person) => person.id === ticket.assigneeId))
const mergedInto = computed(() => state.tickets.find((row) => row.id === ticket.mergedIntoId))
const canWrite = computed(() => can(state, "support:write") && !ticket.mergedIntoId)
const open = computed(() => ticket.status !== "closed")
const closing = ref(false)
const merging = ref(false)
const messages = computed(() => ticket.messages.map((message) => ({
  message,
  author: state.team.find((person) => person.id === message.authorId) ?? state.contacts.find((person) => person.id === message.authorId),
})))

function merge(into: string) {
  actions.mergeTickets(ticket.id, into)
  router.navigate(path + "/" + into)
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="ticket.subject" :back="{ to: path, label: t('Tickets') }"><template #description><bdi class="tabular-nums">#{{ ticket.number }}</bdi> · {{ company?.name ?? requester?.name }} · {{ t(channelLabels[ticket.channel]) }}</template><template #badges><TicketStatus :status="ticket.status" /></template><template v-if="canWrite" #actions>
          <Button @click="merging = true"><GitMerge v-bind="icon" />{{ t("Merge ticket") }}</Button>
          <template v-if="open"><Button @click="closing = true"><CircleCheck v-bind="icon" />{{ t("Close ticket") }}</Button></template><template v-else><Button :data-agent-confirm="`Reopens ticket #${ticket.number}`" @click="() => actions.setTicketStatus(ticket.id, 'open')"><RotateCcw v-bind="icon" />{{ t("Reopen ticket") }}</Button></template>
        </template></PageHeader>
    <p v-if="mergedInto" class="rounded-xl bg-muted px-4 py-3 text-[13px]">
        {{ t("This ticket was merged into") }} <InlineLink :to="`${path}/${mergedInto.id}`">#{{ mergedInto.number }} · {{ mergedInto.subject }}</InlineLink>
      </p>
    <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Card aria-labelledby="ticket-conversation" class="min-w-0 gap-0 pb-0"><template #render="{ props, children }"><section v-bind="props"><component :is="children" /></section></template>
        <CardHeader class="border-b border-border pb-4">
          <CardTitle id="ticket-conversation"><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Conversation") }}</CardTitle>
        </CardHeader>
        <CardContent class="min-w-0">
          <ol class="divide-y divide-border">
            <li v-for="({ message, author }) in messages" :key="message.id" class="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4">
                  <PersonAvatar :person="author" size="md" />
                  <div class="min-w-0 space-y-2">
                    <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span class="font-semibold">{{ author?.name ?? t("Unknown sender") }}</span>
                      <bdi><time :datetime="message.at" class="text-[11.5px] text-muted-foreground tabular-nums">{{ when(message.at, readerLanguage) }}</time></bdi>
                      <Badge v-if="message.internal" variant="outline">{{ t("Internal note") }}</Badge>
                    </div>
                    <p dir="auto" :class="`break-words whitespace-pre-wrap leading-relaxed ${message.internal ? 'rounded-lg bg-amber-500/10 px-3 py-2' : ''}`">{{ message.body }}</p>
                    <Attachment v-for="file in message.attachments" :key="file.id" size="sm">
                        <AttachmentMedia><FileImage v-bind="icon" /></AttachmentMedia>
                        <AttachmentContent>
                          <AttachmentTitle>{{ file.name }}</AttachmentTitle>
                          <AttachmentDescription>{{ t("{size} KB", { size: count(Math.ceil(file.size / 1024), readerLanguage) }) }}</AttachmentDescription>
                        </AttachmentContent>
                      </Attachment>
                  </div>
                </li>
          </ol>
        </CardContent>
        <TicketComposer v-if="canWrite && open" :ticket="ticket" />
      </Card>
      <aside :aria-label="t('Ticket context')" class="flex min-w-0 flex-col gap-4">
        <Card class="gap-4">
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Ticket details") }}</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            <template v-if="canWrite && open">
                <LabelledField :label="t('Status')">
                  <Choice :label="t('Status')" :value="ticket.status" :options="options(statusLabels, t).filter((option) => option.value !== 'closed')" @change="(value: string) => actions.setTicketStatus(ticket.id, value as Ticket['status'])" />
                </LabelledField>
                <LabelledField :label="t('Assignee')">
                  <Choice :label="t('Assignee')" :value="ticket.assigneeId ?? 'unassigned'" :options="[{ value: 'unassigned', label: t('Unassigned') }, ...state.team.filter((person) => person.status === 'active').map((person) => ({ value: person.id, label: person.name }))]" @change="(value: string) => actions.assignTicket(ticket.id, value === 'unassigned' ? undefined : value)" />
                </LabelledField>
                <LabelledField :label="t('Priority')">
                  <Choice :label="t('Priority')" :value="ticket.priority" :options="options(priorityLabels, t)" @change="(value: string) => actions.updateTicket(ticket.id, { priority: value as Ticket['priority'] })" />
                </LabelledField>
              </template><template v-else><dl class="space-y-3">
                <div class="flex items-center justify-between gap-2"><dt class="text-muted-foreground">{{ t("Assignee") }}</dt><dd>{{ assignee?.name ?? t("Unassigned") }}</dd></div>
                <div class="flex items-center justify-between gap-2"><dt class="text-muted-foreground">{{ t("Priority") }}</dt><dd><Priority :value="ticket.priority" /></dd></div>
              </dl></template>
            <dl class="space-y-3 border-t border-border pt-3">
              <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <dt class="text-muted-foreground">{{ t("First response SLA") }}</dt><dd><TicketSla :ticket="ticket" :now="now" /></dd>
              </div>
              <div class="flex items-center justify-between gap-2">
                <dt class="text-muted-foreground">{{ t("Channel") }}</dt><dd>{{ t(channelLabels[ticket.channel]) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-2">
                <dt class="text-muted-foreground">{{ t("Created") }}</dt><dd><bdi><time :datetime="ticket.createdAt" class="tabular-nums">{{ when(ticket.createdAt, readerLanguage) }}</time></bdi></dd>
              </div>
              <div v-if="ticket.tags.length > 0" class="flex items-center justify-between gap-2">
                  <dt class="text-muted-foreground">{{ t("Tags") }}</dt>
                  <dd class="flex flex-wrap justify-end gap-1"><Badge v-for="tag in ticket.tags" :key="tag" variant="secondary">{{ peopleTextOrSelf(readerLanguage, tag) }}</Badge></dd>
                </div>
            </dl>
          </CardContent>
        </Card>
        <Card v-if="requester" class="gap-3">
            <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Requester") }}</CardTitle></CardHeader>
            <CardContent class="flex min-w-0 items-start gap-3">
              <PersonAvatar :person="requester" size="md" />
              <div class="min-w-0">
                <InlineLink :to="`/crm/contacts/${requester.id}`">{{ requester.name }}</InlineLink>
                <p class="break-all text-muted-foreground">{{ requester.email }}</p>
                <InlineLink v-if="company" :to="`/crm/companies/${company.id}`" class="mt-1 text-[12px] font-medium">{{ company.name }}</InlineLink>
              </div>
            </CardContent>
          </Card>
      </aside>
    </div>
    <template v-if="canWrite">
        <AlertDialog :open="closing" @open-change="(next: boolean) => closing = next">
          <AlertDialogBackdrop />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{{ t("Close ticket #{number}?", { number: ticket.number }) }}</AlertDialogTitle>
              <AlertDialogDescription>{{ t("Reopen this ticket if a new reply or internal note is needed.") }}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose>{{ t("Keep open") }}</AlertDialogClose>
              <AlertDialogClose variant="destructive" :data-agent-confirm="`Closes ticket #${ticket.number}`" @click="() => actions.setTicketStatus(ticket.id, 'closed')">
                {{ t("Close ticket") }}
              </AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <MergeTicketDialog :ticket="ticket" :open="merging" @open-change="(next: boolean) => merging = next" @merge="merge" />
      </template>
  </div>
</template>
