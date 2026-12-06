<script setup lang="ts">
import { Ellipsis, MailPlus, Upload } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Member } from "../data"
import { count, date } from "../format"
import { translate, useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { RemovalDialog } from "../settings-kit"
import { can, me, useStore } from "../store"
import ImportDialog from "./ImportDialog.vue"
import InviteDialog from "./InviteDialog.vue"
import RoleDialog from "./RoleDialog.vue"
import { availableSeats } from "./team"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const t = useT()
const language = computed(() => state.appearance.language)
const person = computed(() => me(state))
const writable = computed(() => can(state, "team:write"))
const seats = computed(() => availableSeats(state))
const inviting = ref(false)
const importing = ref(false)
const editing = ref<Member | null>(null)
const removing = ref<Member | null>(null)
const rows = computed(() => state.team.map((member) => {
  const self = person.value?.id === member.id
  const role = state.roles.find(({ id }) => id === member.role)
  const manageable = !self && member.role !== "owner" && role?.permissions.every((permission) => can(state, permission))
  return { member, self, role, manageable }
}))
const removal = computed(() => removing.value && writable.value ? {
  title: t("Remove {name}?").replace("{name}", removing.value.name),
  description: t("They will lose access to this workspace."),
  label: t("Remove member"), confirm: `Removes ${removing.value.name} from the team`,
  run: () => actions.removeMember(removing.value!.id),
} : null)
</script>

<template>
  <Card class="gap-3">
    <CardHeader class="max-sm:has-data-[slot=card-action]:grid-cols-1">
      <CardTitle>{{ t("Members") }}</CardTitle>
      <CardDescription>
        {{ t("{count} members").replace("{count}", count(state.team.length, language)) }}<template v-if="Number.isFinite(seats)"> · {{ t("{count} seats available").replace("{count}", count(seats, language)) }}</template>
      </CardDescription>
      <CardAction v-if="writable" class="flex flex-wrap gap-2 max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start">
        <Button :disabled="!seats" @click="importing = true">
          <Upload v-bind="icon" />
          {{ t("Import CSV") }}
        </Button>
        <Button variant="primary" :disabled="!seats" @click="inviting = true">
          <MailPlus v-bind="icon" />
          {{ t("Invite member") }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
      <Table :aria-label="t('Members')" class="w-full [--table-height:var(--fd-row-tall,3.5rem)]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Person") }}</TableHead>
            <TableHead class="px-1.5 text-start sm:w-40">{{ t("Role") }}</TableHead>
            <TableHead class="hidden text-start md:table-cell">{{ t("Last active") }}</TableHead>
            <TableHead v-if="writable" class="w-9 px-1 sm:w-14"><span class="sr-only">{{ t("Actions") }}</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="{ member, self, role, manageable } in rows" :key="member.id">
            <TableCell class="w-full max-w-0 py-2 sm:w-auto sm:max-w-none">
              <div class="flex min-w-0 items-center gap-2.5">
                <PersonAvatar :person="member" size="md" />
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="flex min-w-0 flex-wrap items-center gap-1.5 whitespace-normal font-medium">
                    {{ member.name }}
                    <span v-if="self" class="text-xs font-normal text-muted-foreground">{{ t("(you)") }}</span>
                    <Badge v-if="member.status === 'invited'" variant="outline">{{ t("Invited") }}</Badge>
                    <Badge v-if="member.status === 'unverified'" variant="outline">{{ t("Unverified") }}</Badge>
                  </span>
                  <bdi class="truncate text-xs text-muted-foreground">{{ member.email }}</bdi>
                </span>
              </div>
            </TableCell>
            <TableCell class="px-1.5 whitespace-normal text-muted-foreground">{{ role?.builtIn ? translate(language, role.name) : role?.name ?? member.role }}</TableCell>
            <TableCell class="hidden text-muted-foreground md:table-cell">{{ date(member.lastActive, language) }}</TableCell>
            <TableCell v-if="writable" class="px-1 text-end">
              <Menu v-if="manageable">
                <MenuTrigger :aria-label="t('Manage {name}').replace('{name}', member.name)">
                  <template #render="{ props }">
                    <Button v-bind="props" variant="ghost" size="icon-sm"><Ellipsis v-bind="icon" /></Button>
                  </template>
                </MenuTrigger>
                <MenuContent align="end">
                  <MenuItem @click="editing = member">{{ t("Change role") }}</MenuItem>
                  <MenuItem @click="removing = member">{{ t("Remove member") }}</MenuItem>
                </MenuContent>
              </Menu>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
  <InviteDialog v-if="inviting && writable" @close="inviting = false" />
  <ImportDialog v-if="importing && writable" @close="importing = false" />
  <RoleDialog v-if="editing && writable" :member="editing" @close="editing = null" />
  <RemovalDialog :removal="removal" @close="removing = null" />
</template>
