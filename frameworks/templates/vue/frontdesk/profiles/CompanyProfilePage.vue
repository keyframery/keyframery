<script setup lang="ts">
import { computed, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"

import { useDashboardFormat } from "../dashboard-widgets"
import { ErrorPage } from "../errors"
import { counted } from "../format"
import { useT } from "../i18n"
import { InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { Fact, Facts, Quiet, Section, useDataText } from "../team-kit"
import { userProfilePath } from "./profile-links"
import ProfileStats from "./ProfileStats.vue"

const props = defineProps<{ id: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const dt = useDataText()
const format = useDashboardFormat()
const company = computed(() => state.companies.find((row) => row.id === props.id))
const owner = computed(() => state.team.find((member) => member.id === company.value?.ownerId))
const contacts = computed(() => state.contacts.filter((contact) => contact.companyId === props.id))
const deals = computed(() => state.deals.filter((deal) => deal.companyId === props.id).map((deal) => ({
  deal, stage: state.dealStages.find((stage) => stage.id === deal.stageId),
})))
const open = computed(() => deals.value.filter(({ stage }) => stage?.kind === "open"))
const won = computed(() => deals.value.filter(({ stage }) => stage?.kind === "won"))
const address = computed(() => {
  if (!company.value) return ""
  const { line1, city, region, postcode, country } = company.value.address
  return [line1, city, region, postcode, country].filter(Boolean).join(", ")
})
const statusName = { prospect: "Prospect", customer: "Customer", former: "Former customer" } as const
const crmPath = computed(() => `/crm/companies/${encodeURIComponent(props.id)}`)
const stats = computed(() => [
  { label: t("Open pipeline"), value: open.value.reduce((n, { deal }) => n + deal.value, 0) / 100, format: (n: number) => format.money(n * 100), detail: counted(t, open.value.length, "{count} open deal", "{count} open deals") },
  { label: t("Won"), value: won.value.reduce((n, { deal }) => n + deal.value, 0) / 100, format: (n: number) => format.money(n * 100), detail: counted(t, won.value.length, "{count} deal won", "{count} deals won") },
  { label: t("Contacts"), value: contacts.value.length, format: format.number, detail: counted(t, company.value?.size ?? 0, "{count} employee", "{count} employees") },
])
</script>

<template>
  <ErrorPage v-if="!company" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :title="company.name" :back="{ to: '/crm/companies', label: t('Companies') }">
      <template #lead><span aria-hidden="true" class="grid size-10 place-items-center rounded-[10px] bg-muted text-[15px] font-semibold">{{ company.name.slice(0, 1) }}</span></template>
      <template #badges><Badge :variant="company.status === 'customer' ? 'success' : company.status === 'prospect' ? 'outline' : 'secondary'">{{ t(statusName[company.status]) }}</Badge></template>
      <template #description>{{ dt(company.industry) }} · <bdi>{{ company.address.city }}</bdi></template>
      <template v-if="router.canOpen(crmPath)" #actions>
        <Button>
          <template #render="{ props: button, children }"><a v-bind="mergeProps(button, linkProps(router, crmPath))"><component :is="children" /></a></template>
          {{ t("Open in CRM") }}
        </Button>
      </template>
    </PageHeader>
    <ProfileStats :label="t('The company in figures')" :items="stats" />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('About')"><p class="max-w-[68ch] text-[14px] leading-relaxed text-pretty" dir="auto">{{ company.description }}</p></Section>
        <Section :title="t('People')">
          <ul v-if="contacts.length" class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <li v-for="contact in contacts" :key="contact.id" class="flex min-w-0 items-center gap-2.5 text-[13px]">
              <PersonAvatar :person="contact" />
              <span class="flex min-w-0 flex-col">
                <InlineLink :to="`/crm/contacts/${encodeURIComponent(contact.id)}`" class="truncate text-start">{{ contact.name }}</InlineLink>
                <span class="truncate text-[12px] text-muted-foreground">{{ dt(contact.title) }}</span>
              </span>
            </li>
          </ul>
          <Quiet v-else>{{ t("No contacts at this company yet.") }}</Quiet>
        </Section>
        <Section :title="t('Deals')">
          <ul v-if="deals.length" class="flex flex-col divide-y divide-border">
            <li v-for="{ deal, stage } in deals" :key="deal.id" class="flex min-w-0 items-center gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
              <InlineLink :to="`/crm/deals/${encodeURIComponent(deal.id)}`" class="min-w-0 flex-1 truncate text-start">{{ deal.name }}</InlineLink>
              <Badge v-if="stage" variant="outline" class="shrink-0"><span aria-hidden="true" class="size-1.5 rounded-full" :style="{ background: stage.color }" />{{ dt(stage.name) }}</Badge>
              <span class="w-24 shrink-0 text-end font-medium tabular-nums"><bdi>{{ format.money(deal.value) }}</bdi></span>
            </li>
          </ul>
          <Quiet v-else>{{ t("No deals with this company yet.") }}</Quiet>
        </Section>
      </div>
      <Section :title="t('Details')">
        <Facts>
          <Fact :label="t('Website')"><a class="underline-offset-4 hover:underline" :href="`https://${company.domain}`" rel="noreferrer" target="_blank"><bdi>{{ company.domain }}</bdi></a></Fact>
          <Fact :label="t('Industry')">{{ dt(company.industry) }}</Fact>
          <Fact :label="t('Size')">{{ counted(t, company.size, "{count} employee", "{count} employees") }}</Fact>
          <Fact :label="t('Owner')"><InlineLink v-if="owner" :to="userProfilePath(owner.id)">{{ owner.name }}</InlineLink><template v-else>—</template></Fact>
          <Fact :label="t('Address')"><bdi>{{ address }}</bdi></Fact>
          <Fact :label="t('Added')"><bdi>{{ format.date(company.createdAt) }}</bdi></Fact>
        </Facts>
      </Section>
    </div>
  </div>
</template>
