<script setup lang="ts">
import { ArrowUpRight, Check } from "@lucide/vue"
import { computed, h, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "@/components/keyframery/description-list"

import { leadPath, leadSources, useQualify } from "../crm-lead"
import { ErrorPage } from "../errors"
import { date } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { can, useStore } from "../store"
import ConvertLeadDialog from "./ConvertLeadDialog.vue"
import LeadStatus from "./LeadStatus.vue"

const { id } = defineProps<{ id: string }>()
const readerLanguage = useLanguage()
const { state } = useStore()
const t = useT()
const qualify = useQualify()
const converting = ref(false)
const lead = computed(() => state.leads.find((row) => row.id === id))
const owner = computed(() => state.team.find((person) => person.id === lead.value?.ownerId))
const company = computed(() => state.companies.find((row) => row.id === lead.value?.companyId))
const contact = computed(() => state.contacts.find((row) => row.id === lead.value?.contactId))
const deal = computed(() => state.deals.find((row) => row.id === lead.value?.dealId))
const writable = computed(() => can(state, "crm:write"))
const details = computed(() => !lead.value ? [] : [
    [t("Email"), h("bdi", {}, lead.value.email)],
    [t("Company"), company.value ? h(InlineLink, { "to": `/crm/companies/${encodeURIComponent(company.value.id)}`, "class": "whitespace-normal text-start" }, { default: () => company.value?.name }) : lead.value.company],
    [t("Source"), t(leadSources[lead.value.source])],
    [t("Owner"), owner.value ? h("span", { "class": "flex items-center gap-2" }, [h(PersonAvatar, { "person": owner.value }), owner.value.name]) : t("Unassigned")],
    [t("Added"), h("time", { "datetime": lead.value.createdAt }, date(lead.value.createdAt, readerLanguage.value))],
  ] as const)
</script>

<template>
  <ErrorPage v-if="!lead" code="404" />
  <div v-else :class="pageStack">
      <PageHeader :title="lead.name" :back='{ to: leadPath, label: t("Leads") }' :description='[lead.title && translate(readerLanguage, lead.title), lead.company].filter(Boolean).join(" · ")'><template #lead><PersonAvatar :person="lead" size="lg" /></template><template #badges><LeadStatus :status="lead.status" /></template><template #actions><template v-if='writable && lead.status !== "converted"'><template v-if='lead.status === "qualified"'><Button variant="primary" @click="() => converting = true"><ArrowUpRight v-bind="icon" class="rtl:-scale-x-100" />{{ t("Convert lead") }}</Button></template><template v-else><Button variant="primary" @click="() => qualify(id)"><Check v-bind="icon" />{{ t("Qualify lead") }}</Button></template></template></template></PageHeader>
      <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Card class="gap-3">
            <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Inquiry details") }}</CardTitle></CardHeader>
            <CardContent>
              <DescriptionList layout="grid" :columns="2" class="[--description-list-gap:0.5rem]">
                <template v-for="([term, value]) in details" :key="term"><DescriptionListItem>
                    <DescriptionListTerm>{{ term }}</DescriptionListTerm>
                    <DescriptionListDetails><DescriptionListValue><template v-if="typeof value === 'string'">{{ value }}</template><component v-else :is="value" /></DescriptionListValue></DescriptionListDetails>
                  </DescriptionListItem></template>
              </DescriptionList>
            </CardContent>
          </Card>
          <template v-if='lead.status === "converted"'><Card class="gap-3">
              <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Conversion records") }}</CardTitle></CardHeader>
              <CardContent>
                <DescriptionList layout="rows" class="[--description-list-gap:0.5rem]">
                  <DescriptionListItem>
                    <DescriptionListTerm>{{ t("Contact") }}</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue><template v-if="contact"><InlineLink :to="`/crm/contacts/${encodeURIComponent(contact.id)}`">{{ contact.name }}</InlineLink></template><template v-else>{{ t("Contact unavailable") }}</template></DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>{{ t("Deal") }}</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue><template v-if="deal"><InlineLink :to="`/crm/deals/${encodeURIComponent(deal.id)}`" class="whitespace-normal text-start">{{ deal.name }}</InlineLink></template><template v-else>{{ t("Deal unavailable") }}</template></DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                </DescriptionList>
              </CardContent>
            </Card></template>
        </div>
        <Card class="gap-3">
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Lead notes") }}</CardTitle></CardHeader>
          <CardContent>
            <p class="whitespace-pre-wrap leading-relaxed text-muted-foreground">{{ lead.notes || t("No notes have been recorded for this lead.") }}</p>
          </CardContent>
        </Card>
      </div>
      <template v-if="writable"><ConvertLeadDialog :lead="lead" :open="converting" @open-change="converting = $event" /></template>
    </div>
</template>
