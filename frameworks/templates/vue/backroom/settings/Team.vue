<script setup lang="ts">
import { computed, ref } from "vue"
import { MailPlus } from "@lucide/vue"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"
import type { Member, Role } from "../data"
import { ago, plural } from "../format"
import { Choice, PersonAvatar, icon } from "../kit"
import { me, useStore } from "../store"
import InviteDialog from "./InviteDialog.vue"
import { ROLES } from "./roles"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const person = computed(() => me(state))
const seats = computed(() => state.plan.usage.find((usage) => usage.label === "Staff seats"))
const isOwner = computed(() => person.value?.role === "owner")
const inviting = ref(false)
const removing = ref<Member | null>(null)
const choices = ROLES.map(({ value, label }) => ({ value, label, disabled: value === "owner" }))

function removeMember() {
  if (removing.value) actions.removeMember(removing.value.id)
  removing.value = null
}
</script>

<template>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>Team</CardTitle>
      <CardDescription>{{ plural(state.team.length, "person", "people") + (seats ? ` · ${seats.limit - state.team.length} of ${seats.limit} seats free` : "") }}</CardDescription>
      <CardAction>
        <Button variant="primary" @click="inviting = true" :disabled="!!seats && state.team.length >= seats.limit">
          <MailPlus v-bind="icon" />
          Invite
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
      <Table aria-label="Team" class="w-full min-w-[620px] [--table-height:var(--br-row-tall,3.5rem)]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">Person</TableHead>
            <TableHead class="w-40 text-start">Role</TableHead>
            <TableHead class="hidden text-start md:table-cell">Last active</TableHead>
            <TableHead class="w-24 text-end">
              <span class="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="m in state.team" :key="m.id">
            <TableCell>
              <span class="flex min-w-0 items-center gap-2.5">
                <PersonAvatar :person="m" size="md" />
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="flex items-center gap-1.5 truncate font-medium">
                    {{ m.name }}
                    <template v-if="(m.id === person?.id)">
                      <span class="text-[12px] font-normal text-muted-foreground">(you)</span>
                    </template>
                    <template v-if="m.status === 'invited'">
                      <Badge variant="outline">Invited</Badge>
                    </template>
                  </span>
                  <span class="truncate text-[12px] text-muted-foreground">{{ m.title || m.email }}</span>
                </span>
              </span>
            </TableCell>
            <TableCell>
              <Choice
                :label="`Role for ${m.name}`"
                :value="m.role"
                :disabled="(m.id === person?.id) || m.role === 'owner' || !isOwner"
                @change="(role) => actions.changeRole(m.id, role as Role)"
                :options="choices"
              />
            </TableCell>
            <TableCell class="hidden text-muted-foreground md:table-cell">{{ m.status === "invited" ? `Invited ${ago(m.lastActive)}` : ago(m.lastActive) }}</TableCell>
            <TableCell class="text-end">
              <template v-if="!(m.id === person?.id) && m.role !== 'owner'">
                <Button size="sm" variant="ghost" @click="removing = m" :disabled="!isOwner">Remove</Button>
              </template>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
  <Card>
    <CardHeader>
      <CardTitle>What each role can do</CardTitle>
    </CardHeader>
    <CardContent>
      <dl class="grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-[120px_1fr]">
        <template v-for="r in ROLES" :key="r.value">
          <dt class="font-medium">{{ r.label }}</dt>
          <dd class="text-muted-foreground">{{ r.hint }}</dd>
        </template>
      </dl>
    </CardContent>
  </Card>
  <InviteDialog :open="inviting" @close="inviting = false" />
  <AlertDialog :open="!!removing" @open-change="(open) => { if (!open) removing = null }">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Remove {{ removing?.name }}?</AlertDialogTitle>
        <AlertDialogDescription>They're signed out at once and can't sign in again. Their notes and order history stay.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>Keep</AlertDialogClose>
        <AlertDialogClose
          variant="destructive"
          :data-agent-confirm="`Removes ${removing?.name} from the team`"
          @click="removeMember"
        >Remove</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
