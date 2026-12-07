<script setup lang="ts">
import { Copy, Trash2, UserPlus } from "@lucide/vue"
import { computed, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"

import { ErrorPage } from "../errors"
import { count } from "../format"
import { translate, useLanguage } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { canEditMember, canGrantRole } from "../people-access"
import { countKey, usePeopleLabel, usePeopleT } from "../people-strings"
import { useRouter } from "../router"
import { useStore } from "../store"
import AssignRoleDialog from "./AssignRoleDialog.vue"
import PermissionMatrix from "./PermissionMatrix.vue"
import RoleEditorDialog from "./RoleEditorDialog.vue"

const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const label = usePeopleLabel()
const language = useLanguage()
const rolesPath = "/team/roles"
const role = computed(() => state.roles.find((entry) => entry.id === props.id))
const name = computed(() => translate(language.value, role.value?.name ?? ""))
const canGrant = computed(() => !!role.value && canGrantRole(state, role.value))
const editable = computed(() => canGrant.value && props.id !== "owner" && props.id !== "admin")
const members = computed(() => state.team.filter((member) => member.role === props.id))
const candidates = computed(() => state.team.filter((member) => member.role !== props.id && member.role !== "owner" && canEditMember(state, member)))
const canAssign = computed(() => canGrant.value && props.id !== "owner" && candidates.value.length > 0)
const dialog = ref<"duplicate" | "delete" | "assign" | null>(null)
const error = ref("")
function remove() {
  try {
    actions.deleteRole(props.id)
    router.navigate(rolesPath)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("The role could not be deleted.")
  }
}
</script>

<template>
  <ErrorPage v-if="!role" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :title="name" :back="{ to: rolesPath, label: t('Roles & permissions') }">
      <template v-if="role.description" #description><bdi>{{ label(role.description) }}</bdi></template>
      <template #badges><Badge variant="outline">{{ t(role.builtIn ? "Built-in" : "Custom") }}</Badge></template>
      <template v-if="canGrant" #actions>
        <Button @click="dialog = 'duplicate'"><Copy v-bind="icon" />{{ t("Duplicate role") }}</Button>
        <Button v-if="!role.builtIn && !members.length" @click="error = ''; dialog = 'delete'"><Trash2 v-bind="icon" />{{ t("Delete role") }}</Button>
      </template>
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <PermissionMatrix :key="role.permissions.join(',')" :role="role" :editable="editable" />
      <Card class="gap-3">
        <CardHeader>
          <CardTitle>
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            {{ t("Assigned users") }}
          </CardTitle>
          <CardDescription>{{ t(countKey(members.length, "1 member", "{count} members"), { count: count(members.length, language) }) }}</CardDescription>
        </CardHeader>
        <CardContent v-if="members.length">
          <ul class="divide-y divide-border/70">
            <li v-for="member in members" :key="member.id" class="flex min-h-11 items-center gap-2.5 py-1.5">
              <PersonAvatar :person="member" size="md" /><InlineLink :to="`/team/users/${encodeURIComponent(member.id)}`">{{ member.name }}</InlineLink>
            </li>
          </ul>
        </CardContent>
        <CardFooter v-if="canAssign"><Button @click="dialog = 'assign'"><UserPlus v-bind="icon" />{{ t("Assign member") }}</Button></CardFooter>
      </Card>
    </div>
    <RoleEditorDialog v-if="dialog === 'duplicate'" :source="role" @close="dialog = null" />
    <AssignRoleDialog v-if="dialog === 'assign' && canAssign" :role="role" :candidates="candidates" @close="dialog = null" />
    <AlertDialog :open="dialog === 'delete'" @open-change="(open: boolean) => { if (!open) dialog = null }">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("Delete {name}?", { name }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("This role will be removed from the workspace.") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <p v-if="error" role="alert" class="mt-3 text-[13px] text-destructive">{{ error }}</p>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <Button variant="destructive" :data-agent-confirm="`Deletes the unassigned role ${role.name}`" @click="remove">{{ t("Delete role") }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
