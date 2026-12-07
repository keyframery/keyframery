<script setup lang="ts">
import { CalendarPlus, Pencil, Plus } from "@lucide/vue"
import { computed, h, mergeProps, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "@/components/keyframery/description-list"

import { companyPath } from "../crm-company"
import { counted } from "../crm-strings"
import type { Activity } from "../data"
import { ErrorPage } from "../errors"
import { date, money } from "../format"
import { translate, useLanguage, useT, type Message } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import CompanyIcon from "./CompanyIcon.vue"
import CompanySheet from "./CompanySheet.vue"
import CompanyStatus from "./CompanyStatus.vue"

const activityLabels = { call: "Call", meeting: "Meeting", note: "Note" } as const satisfies Record<Activity["type"], Message>
const props = defineProps<{ id: string }>()
const readerLanguage = useLanguage()
const { state } = useStore()
const t = useT()
const router = useRouter()
const editing = ref(false)
const createDeal = computed(() => "/wizards/deal?company=" + encodeURIComponent(props.id))
const logActivity = computed(() => "/crm/activities?company=" + encodeURIComponent(props.id) + "&log=1")
const dealLink = computed(() => linkProps(router, createDeal.value))
const activityLink = computed(() => linkProps(router, logActivity.value))
const company = computed(() => state.companies.find((row) => row.id === props.id))
const owner = computed(() => state.team.find((person) => person.id === company.value?.ownerId))
const contacts = computed(() => state.contacts.filter((row) => row.companyId === props.id))
const deals = computed(() => state.deals.filter((row) => row.companyId === props.id))
const stages = computed(() => new Map(state.dealStages.map((stage) => [stage.id, stage])))
const activities = computed(() => state.activities
    .filter((row) => row.companyId === props.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5))
const address = computed(() => !company.value ? [] : [
    company.value.address.line1,
    [company.value.address.city, [company.value.address.region, company.value.address.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    company.value.address.country,
  ].filter(Boolean))
const details = computed(() => !company.value ? [] : [
    [t("Owner"), owner.value ? h("span", { "class": "flex items-center gap-2" }, [h(PersonAvatar, { "person": owner.value }), owner.value.name]) : t("Unassigned")],
    [t("Team size"), company.value.size > 0 ? counted(t, company.value.size, "{count} person", "{count} people") : t("Not recorded")],
    [t("Location"), address.value.length ? h("span", address.value.map((line) => h("span", { key: line, class: "block" }, line))) : t("Not recorded")],
    [t("Added"), date(company.value.createdAt, readerLanguage.value)],
  ] as const)
</script>

<template>
  <ErrorPage v-if="!company" code="404" />
  <div v-else :class="pageStack">
      <PageHeader :title="company.name" :back='{ to: companyPath, label: t("Companies") }'><template #lead><CompanyIcon large /></template><template #badges><CompanyStatus :status="company.status" /></template><template #description>{{ translate(readerLanguage, company.industry) }} <span aria-hidden>·</span> <bdi>{{ company.domain }}</bdi></template><template #actions>
            <template v-if='can(state, "crm:write")'><Button @click="() => editing = true"><Pencil v-bind="icon" />{{ t("Edit company") }}</Button></template>
            <template v-if='can(state, "crm:write") && router.canOpen(logActivity)'><Button><template #render="{ props, children }"><a v-bind="mergeProps(props, activityLink)"><component :is="children" /></a></template><CalendarPlus v-bind="icon" />{{ t("Log activity") }}</Button></template>
            <template v-if="router.canOpen(createDeal)"><Button variant="primary"><template #render="{ props, children }"><a v-bind="mergeProps(props, dealLink)"><component :is="children" /></a></template><Plus v-bind="icon" />{{ t("Create deal") }}</Button></template>
          </template></PageHeader>
      <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Card class="gap-2">
            <CardHeader>
              <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Contacts") }}</CardTitle>
            </CardHeader>
            <CardContent>
              <template v-if="contacts.length"><ul class="divide-y divide-border">
                  <template v-for="(contact) in contacts" :key="contact.id"><li class="flex min-w-0 items-center gap-2.5 py-2.5">
                      <PersonAvatar :person="contact" size="md" />
                      <span class="flex min-w-0 flex-col items-start">
                        <InlineLink :to="`/crm/contacts/${encodeURIComponent(contact.id)}`">{{ contact.name }}</InlineLink>
                        <span class="text-[12px] text-muted-foreground">{{ translate(readerLanguage, contact.title) }}</span>
                      </span>
                    </li></template>
                </ul></template><template v-else><p class="py-2 text-muted-foreground">{{ t("No contacts are linked to this company.") }}</p></template>
            </CardContent>
          </Card>

          <Card class="gap-2">
            <CardHeader>
              <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Deals") }}</CardTitle>
            </CardHeader>
            <CardContent>
              <template v-if="deals.length"><ul class="divide-y divide-border">
                  <li v-for="deal in deals" :key="deal.id" class="flex items-start justify-between gap-3 py-2.5">
                    <div class="flex min-w-0 flex-col items-start gap-1">
                      <InlineLink :to="'/crm/deals/' + encodeURIComponent(deal.id)" class="whitespace-normal text-start">{{ deal.name }}</InlineLink>
                      <Badge v-if="stages.get(deal.stageId)" :variant="stages.get(deal.stageId)?.kind === 'won' ? 'success' : 'secondary'">{{ translate(readerLanguage, stages.get(deal.stageId)!.name) }}</Badge>
                    </div>
                    <span class="shrink-0 pt-0.5 font-medium tabular-nums"><bdi>{{ money(deal.value, readerLanguage) }}</bdi></span>
                  </li>
                </ul></template><template v-else><p class="py-2 text-muted-foreground">{{ t("No deals are linked to this company.") }}</p></template>
            </CardContent>
          </Card>

          <Card class="gap-2">
            <CardHeader>
              <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Recent activity") }}</CardTitle>
            </CardHeader>
            <CardContent>
              <template v-if="activities.length"><ul class="divide-y divide-border">
                  <template v-for="(activity) in activities" :key="activity.id"><li class="flex items-start justify-between gap-3 py-2.5">
                      <div class="flex min-w-0 flex-col items-start">
                        <InlineLink :to="`/crm/activities/${encodeURIComponent(activity.id)}`" class="whitespace-normal text-start">{{ activity.title }}</InlineLink>
                        <span class="text-[12px] text-muted-foreground">{{ t(activityLabels[activity.type]) }}</span>
                      </div>
                      <time :datetime="activity.createdAt" class="shrink-0 pt-0.5 text-[12px] text-muted-foreground">{{ date(activity.createdAt, readerLanguage) }}</time>
                    </li></template>
                </ul></template><template v-else><p class="py-2 text-muted-foreground">{{ t("No activity has been logged for this company.") }}</p></template>
            </CardContent>
          </Card>
        </div>
        <Card class="gap-3">
          <CardHeader>
            <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("About the company") }}</CardTitle>
          </CardHeader>
          <CardContent>
            <template v-if="company.description"><p class="mb-3 leading-relaxed text-muted-foreground">{{ company.description }}</p></template>
            <DescriptionList layout="stacked" class="[--description-list-gap:0.5rem]">
              <template v-for="([term, value]) in details" :key="term"><DescriptionListItem>
                  <DescriptionListTerm>{{ term }}</DescriptionListTerm>
                  <DescriptionListDetails><DescriptionListValue><template v-if="typeof value === 'string'">{{ value }}</template><component v-else :is="value" /></DescriptionListValue></DescriptionListDetails>
                </DescriptionListItem></template>
            </DescriptionList>
          </CardContent>
        </Card>
      </div>
      <template v-if='can(state, "crm:write")'><CompanySheet :company="company" :open="editing" @close="() => editing = false" /></template>
    </div>
</template>
