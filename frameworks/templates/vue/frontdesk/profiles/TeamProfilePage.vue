<script setup lang="ts">
import { Search } from "@lucide/vue"
import { computed, mergeProps, useId } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"

import type { Member } from "../data"
import { count, counted, fill } from "../format"
import { useLanguage, useT } from "../i18n"
import { Choice, icon, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import { memberTitle, Quiet, useDataText } from "../team-kit"
import { departmentsOf, userProfilePath } from "./profile-links"

const { state } = useStore()
const router = useRouter()
const t = useT()
const dt = useDataText()
const language = useLanguage()
const id = useId()
const search = computed(() => router.query.get("q") ?? "")
const department = computed(() => router.query.get("department") ?? "all")
const departments = computed(() => departmentsOf(state.team))
const groups = computed(() => {
  const needle = search.value.trim().toLowerCase()
  const matches = (member: Member) => !needle || [member.name, member.title, memberTitle(member, language.value), member.email, member.department ?? "", member.department ? dt(member.department) : ""].some((value) => value.toLowerCase().includes(needle))
  return departments.value
    .filter(([name]) => department.value === "all" || name === department.value)
    .map(([name, members]) => [name, members.filter(matches)] as const)
    .filter(([, members]) => members.length)
})
const shown = computed(() => groups.value.reduce((n, [, members]) => n + members.length, 0))
function query(event: Event) {
  router.setQuery({ q: (event.target as HTMLInputElement).value || null }, { replace: true })
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Team profile')" :description="fill(t('{people} across {departments}.'), { people: counted(t, state.team.length, '{count} person', '{count} people'), departments: counted(t, departments.length, '{count} department', '{count} departments') })">
      <template v-if="can(state, 'team:write') && router.canOpen('/team/users/new')" #actions>
        <Button variant="primary">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/team/users/new'))"><component :is="children" /></a></template>
          {{ t("Invite people") }}
        </Button>
      </template>
    </PageHeader>
    <div class="flex flex-wrap items-center gap-2">
      <div class="relative w-full sm:w-72">
        <Search v-bind="icon" class="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" :aria-label="t('Search people')" :placeholder="t('Search people')" :value="search" class="ps-8" @input="query" />
      </div>
      <div class="w-full sm:w-52">
        <Choice :label="t('Department')" :value="department"
          :options="[{ value: 'all', label: t('All departments') }, ...departments.map(([name]) => ({ value: name, label: dt(name) }))]"
          @change="(value) => router.setQuery({ department: value === 'all' ? null : value }, { replace: false })" />
      </div>
      <span class="text-[13px] text-muted-foreground sm:ms-auto">{{ counted(t, shown, "{count} person", "{count} people") }}</span>
    </div>
    <template v-if="groups.length">
      <section v-for="([name, members], index) in groups" :key="name" :aria-labelledby="`${id}-dept-${index}`" class="flex flex-col gap-3">
        <h2 :id="`${id}-dept-${index}`" class="flex items-baseline gap-2 text-[15px] font-semibold">
          {{ dt(name) }}<span class="text-[13px] font-normal text-muted-foreground tabular-nums">{{ count(members.length, t.language) }}</span>
        </h2>
        <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <li v-for="member in members" :key="member.id">
            <a v-bind="linkProps(router, userProfilePath(member.id))" class="flex h-full min-w-0 items-center gap-3 rounded-[12px] bg-card p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--ring)] focus-visible:outline-2 focus-visible:outline-ring">
              <PersonAvatar :person="member" size="md" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-[13px] font-semibold">{{ member.name }}</span>
                <span class="truncate text-[12px] text-muted-foreground">{{ memberTitle(member, language) }}</span>
              </span>
              <Badge v-if="member.status === 'invited'" variant="outline" class="shrink-0">{{ t("Invited") }}</Badge>
            </a>
          </li>
        </ul>
      </section>
    </template>
    <Card v-else><CardContent class="py-10 text-center"><Quiet>{{ t("No one matches that search.") }}</Quiet></CardContent></Card>
  </div>
</template>
