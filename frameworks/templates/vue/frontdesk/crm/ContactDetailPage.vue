<script setup lang="ts">
import { computed, h, mergeProps, nextTick, ref, type ComponentPublicInstance } from "vue"
import { Pencil, Plus } from "@lucide/vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import {
  DescriptionList,
} from "@/components/keyframery/description-list"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/keyframery/tabs"

import CrmActivityTimeline from "./CrmActivityTimeline.vue"
import ContactSheet from "./ContactSheet.vue"
import { lastContactAt } from "../crm-values"
import type { Task } from "../data"
import { ErrorPage } from "../errors"
import { counted, fill } from "../crm-strings"
import { count, date, money } from "../format"
import { translate, useLanguage, useT, type Message } from "../i18n"
import { icon, InlineLink, linkLook, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"

import { viewerMail } from "../viewer-records"
import ContactBadge from "./ContactBadge.vue"
import DetailField from "./DetailField.vue"
import RelatedRecords from "./RelatedRecords.vue"

const taskStatus = {
  backlog: "Backlog",
  todo: "To do",
  "in-progress": "In progress",
  review: "In review",
  done: "Done",
} as const satisfies Record<Task["status"], Message>

const props = defineProps<{ id: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const editing = ref(false)
const tabElements = new Map<string, HTMLElement>()

function saveTab(id: string, el: Element | ComponentPublicInstance | null) {
  const node = el && "$el" in el ? el.$el : el
  if (node instanceof HTMLElement) tabElements.set(id, node)
  else tabElements.delete(id)
}

async function openPreview(next: "deals" | "notes") {
  router.setQuery({ tab: next })
  await nextTick()
  tabElements.get(next)?.focus()
}

const contact = computed(() => state.contacts.find((row) => row.id === props.id))
const company = computed(() => state.companies.find((row) => row.id === contact.value?.companyId))
const owner = computed(() => state.team.find((row) => row.id === contact.value?.ownerId))
const activities = computed(() => state.activities.filter((row) => row.contactId === props.id))
const deals = computed(() => state.deals.filter((row) => row.contactId === props.id))
const stages = computed(() => new Map(state.dealStages.map((stage) => [stage.id, stage])))
const openDeals = computed(() => deals.value.filter((deal) => stages.value.get(deal.stageId)?.kind === "open"))
const lastContact = computed(() => lastContactAt(activities.value))
const lifetime = computed(() => can(state, "billing:read") ? state.invoices.reduce((total, invoice) =>
  invoice.contactId === props.id && invoice.status === "paid" ? total + invoice.total : total, 0) : null)
const dealRows = computed(() => deals.value.map((deal) => {
  const stage = stages.value.get(deal.stageId)
  return {
    id: deal.id, title: deal.name, to: "/crm/deals/" + encodeURIComponent(deal.id),
    description: stage ? translate(language.value, stage.name) : undefined,
    detail: h("bdi", money(deal.value, language.value)),
  }
}))
const canReadNotes = computed(() => can(state, "notes:read"))
const canReadTasks = computed(() => can(state, "tasks:read"))
const canReadMail = computed(() => can(state, "mail:read"))
const notes = computed(() => canReadNotes.value ? state.notes.filter((row) => row.contactId === props.id) : [])
const taskRows = computed(() => canReadTasks.value ? state.tasks.filter((row) => row.contactId === props.id).map((row) => ({
  id: row.id, title: row.title, to: "/tasks/" + encodeURIComponent(row.id),
  description: row.dueAt ? fill(t("Due {date}"), { date: date(row.dueAt, language.value) }) : undefined,
  detail: h(Badge, { variant: row.status === "done" ? "success" : "secondary" }, { default: () => t(taskStatus[row.status]) }),
})) : [])
const emails = computed(() => canReadMail.value && contact.value
  ? viewerMail(state).filter((row) => row.participants.some((email) => email.toLowerCase() === contact.value?.email.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  : [])
const canEdit = computed(() => can(state, "crm:write"))
const tabs = computed(() => [
  { id: "timeline", label: t("Timeline") },
  { id: "deals", label: t("Deals") },
  { id: "notes", label: t("Notes") },
  ...(canReadTasks.value ? [{ id: "tasks", label: t("Tasks") }] : []),
  ...(canReadMail.value ? [{ id: "emails", label: t("Emails") }] : []),
])
const tab = computed(() => tabs.value.find((item) => item.id === router.query.get("tab"))?.id ?? "timeline")
const activityPath = computed(() => "/crm/activities?log=1&contact=" + encodeURIComponent(props.id))
</script>

<template>
  <ErrorPage v-if="!contact" code="404" />
  <div v-else :class="pageStack">
      <PageHeader :title="contact.name" :back='{ to: "/crm/contacts", label: t("Contacts") }' :description="contact.title ? translate(language, contact.title) : company?.name"><template #lead><PersonAvatar :person="contact" size="lg" /></template><template #badges><ContactBadge :status="contact.status" /></template><template #actions><template v-if="canEdit"><Button @click="() => editing = true"><Pencil v-bind="icon" />{{ t("Edit contact") }}</Button></template></template></PageHeader>

      <Card class="gap-0 [--card-padding:0.875rem] sm:[--card-padding:1rem]">
        <CardContent>
          <dl :class='`grid grid-cols-2 gap-4 sm:divide-x sm:divide-border ${lifetime !== null ? "sm:grid-cols-3" : ""}`'>
            <template v-for='({ label, value }) in [
              { label: t("Open deals"), value: count(openDeals.length, language) },
              { label: t("Last contact"), value: lastContact ? date(lastContact, language) : "—" },
              ...(lifetime === null ? [] : [{ label: t("Lifetime value"), value: money(lifetime, language) }]),
            ]' :key="label"><div class="flex min-w-0 flex-col gap-1 sm:pe-4">
                <dt class="text-xs text-muted-foreground">{{ label }}</dt>
                <dd class="text-[15px] font-semibold tracking-tight tabular-nums"><bdi>{{ value }}</bdi></dd>
              </div></template>
          </dl>
        </CardContent>
      </Card>

      <div class="grid min-w-0 items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.44fr)]">
        <Tabs :value="tab" @value-change='(next) => router.setQuery({ tab: next === "timeline" ? null : next })' class="min-w-0">
          <div class="max-w-full overflow-x-auto p-0.5">
            <TabsList :aria-label='t("Contact")'>
              <template v-for="({ id: value, label }) in tabs" :key="value"><TabsTab :value="value" :ref="(el) => saveTab(value, el)">{{ label }}</TabsTab></template>
            </TabsList>
          </div>
          <TabsPanel value="timeline" class="mt-3">
            <Card>
              <CardHeader>
                <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Timeline") }}</CardTitle>
                <template v-if="canEdit"><CardAction><Button size="sm"><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, activityPath))"><component :is="children" /></a></template><Plus v-bind="icon" />{{ t("Log activity") }}</Button></CardAction></template>
              </CardHeader>
              <CardContent>
                <template v-if="activities.length"><CrmActivityTimeline :rows="activities" /></template><template v-else><Empty class="min-h-24 py-6">
                    <EmptyHeader>
                      <EmptyTitle>{{ t("No activity yet") }}</EmptyTitle>
                      <EmptyDescription>{{ t("Calls, meetings and notes for this contact will appear here.") }}</EmptyDescription>
                    </EmptyHeader>
                  </Empty></template>
              </CardContent>
            </Card>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Deals") }}</CardTitle>
                  <CardAction><Button size="sm" variant="ghost" @click='() => openPreview("deals")'>{{ t("All deals") }}</Button></CardAction>
                </CardHeader>
                <CardContent>
                  <RelatedRecords :empty='t("No deals for this contact")' :rows="dealRows.slice(0, 2)" />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Notes") }}</CardTitle>
                  <CardAction><Button size="sm" variant="ghost" @click='() => openPreview("notes")'>{{ t("All notes") }}</Button></CardAction>
                </CardHeader>
                <CardContent>
                  <template v-if="contact.notes"><p class="line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">{{ contact.notes }}</p></template><template v-else><RelatedRecords :empty='t("No notes for this contact")' :rows="notes.slice(0, 1).map((note) => ({
                      id: note.id, title: note.title, to: `/notes/${encodeURIComponent(note.id)}`, detail: date(note.updatedAt, language),
                    }))" /></template>
                </CardContent>
              </Card>
            </div>
          </TabsPanel>
          <TabsPanel value="deals" class="mt-3">
            <Card>
              <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Deals") }}</CardTitle></CardHeader>
              <CardContent>
                <RelatedRecords :empty='t("No deals for this contact")' :rows="dealRows" />
              </CardContent>
            </Card>
          </TabsPanel>
          <TabsPanel value="notes" class="mt-3">
            <Card>
              <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Notes") }}</CardTitle></CardHeader>
              <CardContent class="flex flex-col gap-4">
                <template v-if="contact.notes"><p class="text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{{ contact.notes }}</p></template>
                <template v-if="(notes.length > 0 || !contact.notes)"><RelatedRecords :empty='t("No notes for this contact")' :rows="notes.map((row) => ({
                    id: row.id, title: row.title, to: `/notes/${encodeURIComponent(row.id)}`, detail: date(row.updatedAt, language),
                  }))" /></template>
              </CardContent>
            </Card>
          </TabsPanel>
          <template v-if="canReadTasks"><TabsPanel value="tasks" class="mt-3">
              <Card>
                <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Tasks") }}</CardTitle></CardHeader>
                <CardContent>
                  <RelatedRecords :empty='t("No tasks for this contact")' :rows="taskRows" />
                </CardContent>
              </Card>
            </TabsPanel></template>
          <template v-if="canReadMail"><TabsPanel value="emails" class="mt-3">
              <Card>
                <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Emails") }}</CardTitle></CardHeader>
                <CardContent>
                  <RelatedRecords :empty='t("No emails with this contact")' :rows='emails.map((row) => ({
                    id: row.id,
                    title: row.subject,
                    to: `/mail/${encodeURIComponent(row.id)}`,
                    description: counted(t, row.messages.length, "{count} message", "{count} messages"),
                    detail: date(row.updatedAt, language),
                  }))' />
                </CardContent>
              </Card>
            </TabsPanel></template>
        </Tabs>

        <aside :aria-label='t("Contact")'>
          <Card>
            <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Contact details") }}</CardTitle></CardHeader>
            <CardContent>
              <DescriptionList layout="stacked" class="[--description-list-gap:0.5rem] [&>div:first-child]:pt-0">
                <DetailField :label='t("Email")'>
                  <Button variant="ghost" size="sm" :class="`${linkLook} max-w-full whitespace-normal text-start font-medium [overflow-wrap:anywhere]`"><template #render="{ props, children }"><a v-bind="props" :href='`mailto:${encodeURIComponent(contact.email).replace("%40", "@")}`'><component :is="children" /></a></template>
                    <bdi>{{ contact.email }}</bdi>
                  </Button>
                </DetailField>
                <template v-if="contact.phone"><DetailField :label='t("Phone")'><bdi>{{ contact.phone }}</bdi></DetailField></template>
                <template v-if="company"><DetailField :label='t("Company")'><InlineLink :to="`/crm/companies/${encodeURIComponent(company.id)}`">{{ company.name }}</InlineLink></DetailField></template>
                <template v-if="owner"><DetailField :label='t("Owner")'>
                    <span class="flex items-center gap-2"><PersonAvatar :person="owner" />{{ owner.name }}</span>
                  </DetailField></template>
                <template v-if="contact.tags.length > 0"><DetailField :label='t("Tags")'>
                    <span class="flex flex-wrap gap-1"><template v-for="(tag) in contact.tags" :key="tag"><Badge variant="outline">{{ translate(language, tag) }}</Badge></template></span>
                  </DetailField></template>
                <DetailField :label='t("Added")'><time :datetime="contact.createdAt">{{ date(contact.createdAt, language) }}</time></DetailField>
              </DescriptionList>
            </CardContent>
          </Card>
        </aside>
      </div>
      <template v-if="canEdit"><ContactSheet :contact="contact" :open="editing" @close="() => editing = false" /></template>
    </div>
</template>
