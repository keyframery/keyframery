<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Stepper } from "@/components/keyframery/stepper"

import { useDealStageMove } from "../crm-deal-stage"
import { fill } from "../crm-strings"
import type { DealStage } from "../data"
import { ErrorPage } from "../errors"
import { count, date, money } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import LocalizedStepperList from "../kit/LocalizedStepperList.vue"
import { Choice, icon, InlineLink, linkLook, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import CrmActivityTimeline from "./CrmActivityTimeline.vue"
import DealOutcomeDialog from "./DealOutcomeDialog.vue"
import DealProducts from "./DealProducts.vue"
import DealStageBadge from "./DealStageBadge.vue"

const props = defineProps<{ id: string }>()
const readerLanguage = useLanguage()
const { state } = useStore()
const router = useRouter()
const t = useT()
const { move, outcome } = useDealStageMove()
const deal = computed(() => state.deals.find((row) => row.id === props.id))
const company = computed(() => state.companies.find((row) => row.id === deal.value?.companyId))
const contact = computed(() => state.contacts.find((row) => row.id === deal.value?.contactId))
const owner = computed(() => state.team.find((row) => row.id === deal.value?.ownerId))
const stage = computed(() => state.dealStages.find((row) => row.id === deal.value?.stageId))
const won = computed(() => state.dealStages.find((row) => row.kind === "won"))
const lost = computed(() => state.dealStages.find((row) => row.kind === "lost"))
const openStages = computed(() => state.dealStages.filter((row) => row.kind === "open"))
const terminal = computed(() => stage.value?.kind === "open" ? won.value ?? lost.value : stage.value)
const stageOption = (row: DealStage) => ({ value: row.id, label: translate(readerLanguage.value, row.name) })
const steps = computed(() => (terminal.value ? [...openStages.value, terminal.value] : openStages.value).map(stageOption))
const currentIndex = computed(() => steps.value.findIndex((step) => step.value === deal.value?.stageId))
const activityLink = computed(() => "/crm/activities?log=1&deal=" + encodeURIComponent(props.id))
const editable = computed(() => can(state, "crm:write"))
const reason = computed(() => stage.value?.kind === "lost" ? deal.value?.lossReason : deal.value?.winReason)
const dealsPath = computed(() => router.query.get("view") === "table" ? "/crm/deals?view=table" : "/crm/deals")
const activities = computed(() => state.activities.filter((row) => row.dealId === props.id))

function changeStage(id: string) {
  const target = openStages.value.find((row) => row.id === id)
  const current = deal.value
  if (target && current) move(current, target)
}
</script>

<template>
  <ErrorPage v-if="!deal" code="404" />
  <div v-else :class="pageStack">
      <PageHeader :title="deal.name" :back='{ to: dealsPath, label: t("Deals") }' :description="company?.name"><template #badges><DealStageBadge :stage="stage" /></template><template #actions><template v-if='editable && stage?.kind === "open"'>
            <template v-if="lost"><Button @click="() => move(deal!, lost!)">{{ t("Mark lost") }}</Button></template>
            <template v-if="won"><Button variant="primary" @click="() => move(deal!, won!)">{{ t("Mark won") }}</Button></template>
          </template></template></PageHeader>

      <template v-if="!!steps.length"><Card class="py-4">
          <CardContent class="flex min-w-0 flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-[15px] font-semibold tracking-tight">{{ t("Deal stage") }}</h2>
              <template v-if="editable && !!openStages.length"><Choice :label='t("Change stage")' :placeholder='t("Choose an open stage")' :value="stage?.id ?? null" class="w-44" :options='stage && stage.kind !== "open"
                      ? [{ ...stageOption(stage), disabled: true }, ...openStages.map(stageOption)]
                      : openStages.map(stageOption)' @change="changeStage" /></template>
            </div>
            <Stepper :aria-label='t("Deal stage")' :interactive="false" :value="deal.stageId" :steps="steps" :completed="steps.slice(0, Math.max(0, currentIndex)).map((step) => step.value)" class="rtl:[&_[data-slot=stepper-step]]:text-start rtl:[&_[data-slot=stepper-connector]]:right-[calc(var(--stepper-size,1.75rem)+10px)] rtl:[&_[data-slot=stepper-connector]]:left-[10px] rtl:[&_[data-slot=stepper-connector]]:after:origin-right">
              <LocalizedStepperList />
            </Stepper>
            <template v-if="deal.closedAt"><div class="border-t border-border pt-3">
                <div class="text-xs tabular-nums text-muted-foreground">{{ fill(t("Closed {date}"), { date: date(deal.closedAt, readerLanguage) }) }}</div>
                <template v-if="reason"><p class="mt-1 whitespace-pre-wrap wrap-anywhere">{{ reason }}</p></template>
              </div></template>
          </CardContent>
        </Card></template>

      <div class="grid min-w-0 gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <DealProducts :deal="deal" />
          <Card>
            <CardHeader class="flex flex-wrap items-center justify-between gap-2">
              <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Activities") }}</CardTitle>
              <template v-if="editable && router.canOpen(activityLink)"><Button size="sm"><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, activityLink))"><component :is="children" /></a></template>
                  <Plus v-bind="icon" />{{ t("Log activity") }}
                </Button></template>
            </CardHeader>
            <CardContent>
              <CrmActivityTimeline :rows="activities" />
            </CardContent>
          </Card>
        </div>

        <aside :aria-label='t("Deal facts")' class="row-start-1 flex min-w-0 flex-col gap-[var(--fd-gap)] lg:col-start-2">
          <Card>
            <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Deal value") }}</CardTitle></CardHeader>
            <CardContent>
              <div class="text-2xl font-semibold tracking-tight tabular-nums">{{ money(deal.value, readerLanguage) }}</div>
              <dl class="mt-3 space-y-2 border-t border-border pt-3">
                <div class="flex flex-wrap justify-between gap-x-3">
                  <dt class="text-muted-foreground">{{ t("Probability") }}</dt><dd class="tabular-nums">{{ fill(t("{number}%"), { number: count(deal.probability, readerLanguage) }) }}</dd>
                </div>
                <div class="flex flex-wrap justify-between gap-x-3">
                  <dt class="text-muted-foreground">{{ t("Expected close") }}</dt><dd class="tabular-nums">{{ date(deal.expectedCloseAt, readerLanguage) }}</dd>
                </div>
                <div class="flex flex-wrap justify-between gap-x-3">
                  <dt class="text-muted-foreground">{{ t("Created") }}</dt><dd class="tabular-nums">{{ date(deal.createdAt, readerLanguage) }}</dd>
                </div>
              </dl>
              <template v-if="deal.notes"><p class="mt-3 border-t border-border pt-3 text-muted-foreground whitespace-pre-wrap wrap-anywhere">{{ deal.notes }}</p></template>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("People and company") }}</CardTitle></CardHeader>
            <CardContent>
              <dl class="flex flex-col gap-3">
                <div>
                  <dt class="text-xs text-muted-foreground">{{ t("Company") }}</dt>
                  <dd><template v-if="company"><InlineLink :to="`/crm/companies/${encodeURIComponent(company.id)}`" class="text-start whitespace-normal">{{ company.name }}</InlineLink></template><template v-else>{{ t("No company") }}</template></dd>
                </div>
                <div>
                  <dt class="text-xs text-muted-foreground">{{ t("Contact") }}</dt>
                  <dd class="mt-1">
                    <template v-if="contact"><span class="flex min-w-0 items-center gap-2">
                        <PersonAvatar :person="contact" />
                        <span class="min-w-0">
                          <InlineLink :to="`/crm/contacts/${encodeURIComponent(contact.id)}`">{{ contact.name }}</InlineLink>
                          <Button size="sm" variant="ghost" :class="`${linkLook} block text-start text-xs font-normal whitespace-normal wrap-anywhere text-muted-foreground`"><template #render="{ props, children }"><a v-bind="props" :href="`mailto:${contact.email}`"><component :is="children" /></a></template>
                            <bdi>{{ contact.email }}</bdi>
                          </Button>
                        </span>
                      </span></template><template v-else>{{ t("No contact") }}</template>
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-muted-foreground">{{ t("Deal owner") }}</dt>
                  <dd class="mt-1 flex items-center gap-2"><PersonAvatar :person="owner" />{{ owner?.name ?? t("Unassigned") }}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
      <DealOutcomeDialog v-if="editable && outcome" v-bind="outcome" @close="outcome = null" />
    </div>
</template>
