<script setup lang="ts">
import { Pencil, UserMinus } from "@lucide/vue"
import { computed, h, mergeProps, ref, type VNodeChild } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/keyframery/tabs"

import type { SecurityEvent } from "../data"
import { ErrorPage } from "../errors"
import { date, when } from "../format"
import { translate, useLanguage } from "../i18n"
import { memberTitle } from "../team-kit"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { canEditMember, permissionAreas } from "../people-access"
import { usePeopleLabel, usePeopleT } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import MemberStatus from "./MemberStatus.vue"
import ProfileSection from "./ProfileSection.vue"

const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const language = useLanguage()
const label = usePeopleLabel()
const usersPath = "/team/users"
const tabs = { overview: "Overview", security: "Security", activity: "Activity", permissions: "Permissions" } as const
const selection = computed(() => Object.keys(tabs).find((tab) => tab === router.query.get("tab")) ?? "overview")
const member = computed(() => state.team.find((person) => person.id === props.id))
const editable = computed(() => member.value && canEditMember(state, member.value))
const removable = computed(() => editable.value && member.value?.role !== "owner" && props.id !== state.session?.memberId)
const role = computed(() => state.roles.find((entry) => entry.id === member.value?.role))
const roleName = computed(() => role.value && translate(language.value, role.value.name))
const rolePath = computed(() => role.value && `/team/roles/${encodeURIComponent(role.value.id)}`)
const account = computed(() => state.session?.memberId === props.id || can(state, "team:write") ? state.accounts[props.id] : undefined)
const description = computed(() => {
  const row = member.value
  if (!row) return ""
  return [memberTitle(row, language.value), row.department && translate(language.value, row.department)].filter(Boolean).join(" · ") || row.email
})
const activity = computed<(SecurityEvent & { to?: string })[]>(() => [
  ...state.feed.filter((entry) => entry.authorId === props.id && router.canOpen(`/team/feed/${entry.id}`)).map((entry) => ({
    id: entry.id, title: entry.title, detail: entry.body, at: entry.at, to: `/team/feed/${entry.id}`,
  })),
  ...state.activities.filter((entry) => entry.ownerId === props.id && router.canOpen(`/crm/activities/${entry.id}`)).map((entry) => ({
    id: entry.id, title: entry.title, detail: entry.body, at: entry.completedAt ?? entry.createdAt, to: `/crm/activities/${entry.id}`,
  })),
  ...(account.value?.securityLog ?? []),
].sort((a, b) => b.at.localeCompare(a.at)))
const permissions = computed(() => permissionAreas.flatMap(({ label: area, read, write }) => {
  const reads = role.value?.permissions.includes(read)
  const writes = !!write && role.value?.permissions.includes(write)
  return reads || writes ? [{ area, title: label(area), access: t(reads && writes ? "View and manage" : writes ? "Manage" : "View") }] : []
}))
const contactItems = computed<[string, VNodeChild][]>(() => [
  [t("Email"), member.value && h("bdi", member.value.email)],
  [t("Phone"), member.value?.phone && h("bdi", member.value.phone)],
  [t("Time zone"), member.value?.timezone],
  [t("About"), member.value?.bio],
])
const accessItems = computed<[string, VNodeChild][]>(() => [
  [t("Role"), rolePath.value && h(InlineLink, { to: rolePath.value }, () => roleName.value)],
  [t("Department"), member.value?.department && translate(language.value, member.value.department)],
  [t("Last active"), member.value && member.value.status !== "invited" && h("bdi", when(member.value.lastActive, language.value))],
])
const securityItems = computed<[string, VNodeChild][]>(() => [
  [t("Email verification"), member.value?.emailVerifiedAt ? t("Verified {date}", { date: date(member.value.emailVerifiedAt, language.value) }) : t("Pending verification")],
  [t("Two-step verification"), account.value && t(account.value.twoStep ? "Enabled" : "Off")],
])
const sessionItems = computed<[string, VNodeChild][]>(() => account.value?.sessions.map((session) => [
  session.device,
  h("span", [h("bdi", session.browser), " · ", h("bdi", session.current ? t("This session") : when(session.lastActive, language.value))]),
]) ?? [])
const removing = ref(false)
const error = ref("")
function setRemoving(open: boolean) {
  error.value = ""
  removing.value = open
}
function remove() {
  try {
    actions.removeMember(props.id)
    router.navigate(usersPath)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("The user could not be removed.")
  }
}
</script>

<template>
  <ErrorPage v-if="!member" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :title="member.name" :description="description" :back="{ to: usersPath, label: t('Users') }">
      <template #lead><PersonAvatar :person="member" size="lg" /></template>
      <template #badges><MemberStatus :status="member.status" /></template>
      <template v-if="editable" #actions>
        <Button v-if="removable" @click="setRemoving(true)"><UserMinus v-bind="icon" />{{ t("Remove user") }}</Button>
        <Button>
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${usersPath}/${encodeURIComponent(id)}/edit`))"><component :is="children" /></a></template>
          <Pencil v-bind="icon" />{{ t("Edit user") }}
        </Button>
      </template>
    </PageHeader>
    <Tabs :value="selection" @value-change="(value) => typeof value === 'string' && router.setQuery({ tab: value === 'overview' ? null : value })">
      <TabsList :aria-label="t('User profile')" class="max-w-full overflow-x-auto">
        <TabsTab v-for="(name, tab) in tabs" :key="tab" :value="tab" class="px-2.5 sm:px-3">{{ t(name) }}</TabsTab>
      </TabsList>
      <TabsPanels>
        <TabsPanel value="overview">
          <div class="grid gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <ProfileSection :title="t('Contact details')" :items="contactItems" />
            <ProfileSection :title="t('Workspace access')" :items="accessItems" />
          </div>
        </TabsPanel>
        <TabsPanel value="security">
          <div class="grid gap-[var(--fd-gap)] lg:grid-cols-2">
            <ProfileSection :title="t('Account security')" :items="securityItems" />
            <ProfileSection v-if="account" :title="t('Active sessions')" :items="sessionItems" :empty="t('No active sessions.')" />
          </div>
        </TabsPanel>
        <TabsPanel value="activity">
          <Card class="max-w-3xl gap-3">
            <CardHeader>
              <CardTitle>
                <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
                {{ t("Recent activity") }}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul v-if="activity.length" class="divide-y divide-border/70">
                <li v-for="event in activity" :key="event.id" class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <div class="min-w-0 flex-1 basis-48">
                    <InlineLink v-if="event.to" :to="event.to">{{ event.title }}</InlineLink>
                    <p v-else class="text-[13px] font-medium">{{ event.title }}</p>
                    <p class="text-xs/5 text-muted-foreground">{{ event.detail }}</p>
                  </div>
                  <bdi><time :datetime="event.at" class="text-xs text-muted-foreground">{{ when(event.at, language) }}</time></bdi>
                </li>
              </ul>
              <p v-else class="text-[13px] text-muted-foreground">{{ t("No activity to show for this user.") }}</p>
            </CardContent>
          </Card>
        </TabsPanel>
        <TabsPanel value="permissions">
          <Card class="max-w-3xl gap-3">
            <CardHeader>
              <CardTitle>
                <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
                {{ t("Permissions") }}
              </CardTitle>
              <CardDescription><bdi v-if="role?.description">{{ label(role.description) }}</bdi><template v-else>{{ t("This user has no permissions.") }}</template></CardDescription>
            </CardHeader>
            <CardContent>
              <p v-if="rolePath" class="mb-3 text-[13px] text-muted-foreground">{{ t("Role") }} · <InlineLink :to="rolePath">{{ roleName }}</InlineLink></p>
              <ul class="grid gap-x-5 sm:grid-cols-2">
                <li v-for="permission in permissions" :key="permission.area" class="flex min-h-10 items-center justify-between gap-3 border-t border-border/70 py-1 text-[13px]">
                  {{ permission.title }}<Badge variant="outline">{{ permission.access }}</Badge>
                </li>
              </ul>
            </CardContent>
          </Card>
        </TabsPanel>
      </TabsPanels>
    </Tabs>
    <AlertDialog v-if="removable" :open="removing" @open-change="setRemoving">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("Remove {name}?", { name: member.name }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("{name} loses access right away. Records they own or are assigned to move to you, and they leave every channel, conversation, event and file share.", { name: member.name }) }}</AlertDialogDescription>
        </AlertDialogHeader>
        <p v-if="error" role="alert" class="mt-3 text-[13px] text-destructive">{{ error }}</p>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Keep user") }}</AlertDialogClose>
          <Button variant="destructive" :data-agent-confirm="`Removes ${member.name} from the workspace and moves their records to you`" @click="remove">{{ t("Remove user") }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
