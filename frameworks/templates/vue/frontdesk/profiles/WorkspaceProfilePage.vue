<script setup lang="ts">
import { Building2, FolderKanban, Pencil, Users } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"

import { useDashboardFormat } from "../dashboard-widgets"
import { counted, fill } from "../format"
import { useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore, workspaceOf } from "../store"
import { Fact, Facts, Quiet, Section, useDataText } from "../team-kit"
import { departmentsOf, userProfilePath } from "./profile-links"
import ProfileStats from "./ProfileStats.vue"

const { state } = useStore()
const router = useRouter()
const t = useT()
const dt = useDataText()
const format = useDashboardFormat()
const settings = computed(() => state.settings)
const workspace = computed(() => workspaceOf(state))
const plan = computed(() => state.plans.find((row) => row.id === state.workspacePlanId))
const departments = computed(() => departmentsOf(state.team))
const owner = computed(() => state.team.find((member) => member.role === "owner"))
const connected = computed(() => state.integrations.filter((integration) => integration.connected))
const address = computed(() => {
  const { line1, city, region, postcode, country } = settings.value.address
  return [line1, city, region, postcode, country].filter(Boolean).join(", ")
})
const stats = computed(() => [
  { label: t("People"), value: state.team.length, icon: Users, format: format.number, detail: plan.value ? fill(t("{count} of {seats} seats used"), { count: format.number(state.team.length), seats: format.number(plan.value.seats) }) : "" },
  { label: t("Departments"), value: departments.value.length, icon: Building2, format: format.number, detail: departments.value[0] ? fill(t("Largest: {name}"), { name: dt(departments.value[0][0]) }) : "" },
  ...(can(state, "projects:read") ? [{ label: t("Active projects"), value: state.projects.filter((project) => project.status === "active").length, icon: FolderKanban, format: format.number, detail: counted(t, state.projects.length, "{count} project in total", "{count} projects in total") }] : []),
])
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="settings.name" :description="workspace.description">
      <template #lead><span aria-hidden="true" class="grid size-10 place-items-center rounded-[10px] bg-[var(--chart-1)] text-[16px] font-semibold text-white">{{ workspace.shortcut }}</span></template>
      <template v-if="plan" #badges><Badge variant="secondary">{{ fill(t("{plan} plan"), { plan: plan.name }) }}</Badge></template>
      <template v-if="can(state, 'settings:write') && router.canOpen('/settings')" #actions>
        <Button>
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/settings'))"><component :is="children" /></a></template>
          <Pencil v-bind="icon" />{{ t("Edit details") }}
        </Button>
      </template>
    </PageHeader>
    <ProfileStats :label="t('The organization in figures')" :items="stats" :columns="stats.length" />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <Section :title="t('Teams')" :description="t('Who works where. Open a team to see everyone in it.')">
        <ul class="grid gap-3 sm:grid-cols-2">
          <li v-for="[name, members] in departments" :key="name">
            <a v-bind="linkProps(router, `/profiles/team?department=${encodeURIComponent(name)}`)" class="flex h-full min-w-0 flex-col gap-3 rounded-[12px] p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--ring)]">
              <span class="flex items-baseline justify-between gap-2">
                <span class="font-semibold">{{ dt(name) }}</span>
                <span class="text-[12px] text-muted-foreground">{{ counted(t, members.length, "{count} person", "{count} people") }}</span>
              </span>
              <span class="flex flex-wrap gap-1" aria-hidden="true">
                <PersonAvatar v-for="person in members.slice(0, 6)" :key="person.id" :person="person" />
                <span v-if="members.length > 6" class="grid h-6 place-items-center rounded-full bg-muted px-1.5 text-[11px] font-medium">+{{ members.length - 6 }}</span>
              </span>
            </a>
          </li>
        </ul>
      </Section>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('Details')">
          <Facts>
            <template v-if="can(state, 'settings:read')">
              <Fact :label="t('Legal name')">{{ settings.legalName }}</Fact>
              <Fact :label="t('Email')"><a class="underline-offset-4 hover:underline" :href="`mailto:${settings.email}`"><bdi>{{ settings.email }}</bdi></a></Fact>
              <Fact :label="t('Address')"><bdi>{{ address }}</bdi></Fact>
            </template>
            <Fact :label="t('Timezone')"><bdi>{{ settings.timezone }}</bdi></Fact>
            <Fact v-if="owner" :label="t('Owner')"><InlineLink :to="userProfilePath(owner.id)">{{ owner.name }}</InlineLink></Fact>
            <Fact :label="t('Since')"><bdi>{{ format.date(workspace.createdAt) }}</bdi></Fact>
          </Facts>
        </Section>
        <Section v-if="can(state, 'settings:read')" :title="t('Connected tools')">
          <ul v-if="connected.length" class="flex flex-col gap-2 text-[13px]">
            <li v-for="integration in connected" :key="integration.id" class="flex min-w-0 items-center justify-between gap-2">
              <span class="font-medium">{{ integration.name }}</span>
              <span class="truncate text-muted-foreground"><bdi>{{ integration.account }}</bdi></span>
            </li>
          </ul>
          <Quiet v-else>{{ t("No tools connected yet.") }}</Quiet>
        </Section>
      </div>
    </div>
  </div>
</template>
