<script setup lang="ts">
import { computed } from "vue"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import { contextFor, recordUrl } from "../crm-activity"
import { fill } from "../crm-strings"
import { ErrorPage } from "../errors"
import { count, when } from "../format"
import { useLanguage, useT } from "../i18n"
import { InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { useStore } from "../store"
import ActivityType from "./ActivityType.vue"

const props = defineProps<{ id: string }>()
const path = "/crm/activities"
const readerLanguage = useLanguage()
const { state } = useStore()
const t = useT()
const activity = computed(() => state.activities.find((row) => row.id === props.id))
const context = computed(() => activity.value ? contextFor(state, activity.value) : undefined)
const company = computed(() => context.value?.company)
const contact = computed(() => context.value?.contact)
const deal = computed(() => context.value?.deal)
const owner = computed(() => context.value?.owner)
</script>

<template>
  <ErrorPage v-if="!activity" code="404" />
  <div v-else :class="pageStack">
      <PageHeader :back='{ to: path, label: t("Activities") }'><template #title><bdi>{{ activity.title }}</bdi></template><template #description><time :datetime="activity.createdAt">{{ when(activity.createdAt, readerLanguage) }} UTC</time></template><template #badges><ActivityType :type="activity.type" /></template></PageHeader>
      <div class="grid min-w-0 gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Activity") }}</CardTitle></CardHeader>
          <CardContent class="space-y-4">
            <p class="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{{ activity.body || t("No notes recorded.") }}</p>
            <template v-if="owner"><div class="flex items-center gap-2 border-t border-border pt-4">
                <PersonAvatar :person="owner" size="md" />
                <div class="text-[13px]"><div class="font-medium">{{ owner.name }}</div><div class="text-xs text-muted-foreground">{{ t("Logged by") }}</div></div>
              </div></template>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Related records") }}</CardTitle></CardHeader>
          <CardContent>
            <dl class="divide-y divide-border text-[13px]">
              <template v-for='([label, value, to]) in [
                [t("Company"), company?.name, company && recordUrl("companies", company.id)],
                [t("Contact"), contact?.name, contact && recordUrl("contacts", contact.id)],
                [t("Deal"), deal?.name, deal && recordUrl("deals", deal.id)],
                ...(activity.duration ? [[t("Duration"), fill(t("{minutes} min"), { minutes: count(activity.duration, readerLanguage) }), undefined]] : []),
              ]' :key="label"><div class="grid grid-cols-[minmax(5rem,1fr)_minmax(0,2fr)] items-baseline gap-2 py-2.5 first:pt-0 last:pb-0">
                  <dt class="text-muted-foreground">{{ label }}</dt>
                  <dd class="break-words"><template v-if="to && value"><InlineLink :to="to" class="whitespace-normal text-start">{{ value }}</InlineLink></template><template v-else>{{ value ?? "—" }}</template></dd>
                </div></template>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
</template>
