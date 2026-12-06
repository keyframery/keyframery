<script setup lang="ts">
import { Check } from "@lucide/vue"
import { computed, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Permission, Role } from "../data"
import { count } from "../format"
import { translate, useLanguage } from "../i18n"
import { icon } from "../kit"
import { permissionAreas } from "../people-access"
import { countKey, usePeopleLabel, usePeopleT } from "../people-strings"
import { can, useStore } from "../store"

const props = defineProps<{ role: Role; editable: boolean }>()
const { state, actions } = useStore()
const t = usePeopleT()
const label = usePeopleLabel()
const language = useLanguage()
const draft = ref(props.role.permissions)
const confirm = ref(false)
const error = ref("")
const roleName = computed(() => translate(language.value, props.role.name))
const dirty = computed(() => draft.value.length !== props.role.permissions.length || draft.value.some((permission) => !props.role.permissions.includes(permission)))
const members = computed(() => state.team.filter((member) => member.role === props.role.id).length)

function change(permission: Permission, read: Permission, write: Permission | null, checked: boolean) {
  draft.value = checked ? [...new Set([...draft.value, permission, read])]
    : draft.value.filter((value) => value !== permission && (permission !== read || value !== write))
  error.value = ""
}
function discard() {
  draft.value = props.role.permissions
  error.value = ""
}
function save() {
  try {
    actions.updateRole(props.role.id, { permissions: draft.value })
    confirm.value = false
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("The permissions could not be saved.")
  }
}
</script>

<template>
  <Card class="min-w-0 gap-3">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ t("Permission matrix") }}
      </CardTitle>
      <CardDescription>{{ t(editable ? "Manage includes permission to view." : "Access granted to this role.") }}</CardDescription>
    </CardHeader>
    <CardContent>
      <Table :aria-label="t('Permission matrix')" class="[--table-height:2.25rem]">
        <TableHeader><TableRow>
          <TableHead scope="col" class="text-start">{{ t("Area") }}</TableHead>
          <TableHead scope="col" class="w-20 text-center">{{ t("View") }}</TableHead>
          <TableHead scope="col" class="w-20 text-center">{{ t("Manage") }}</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          <TableRow v-for="{ label: area, read, write } in permissionAreas" :key="area">
            <TableCell class="font-medium">{{ label(area) }}</TableCell>
            <TableCell v-for="(permission, index) in [read, write]" :key="index" class="px-3! text-center">
              <span v-if="permission && editable" class="inline-flex align-middle">
                <Checkbox :aria-label="t('{action} {area}', { action: t(index === 0 ? 'View' : 'Manage'), area: label(area) })"
                  :checked="draft.includes(permission)" :disabled="!can(state, permission) || !can(state, read)"
                  @checked-change="(checked: boolean | 'indeterminate') => change(permission!, read, write, checked === true)" />
              </span>
              <span v-else-if="permission && role.permissions.includes(permission)" class="inline-flex items-center">
                <Check v-bind="icon" class="text-foreground" /><span class="sr-only">{{ t("Allowed") }}</span>
              </span>
              <span v-else class="text-muted-foreground">
                <template v-if="permission">—</template><span v-else class="sr-only">{{ t("Not available") }}</span>
              </span>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
    <CardFooter v-if="editable" class="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-3">
      <Button :disabled="!dirty" @click="discard">{{ t("Discard changes") }}</Button>
      <Button variant="primary" :disabled="!dirty" @click="confirm = true">{{ t("Save permissions") }}</Button>
    </CardFooter>
    <AlertDialog v-model:open="confirm">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("Save these permissions?") }}</AlertDialogTitle>
          <AlertDialogDescription>{{ members
            ? t("The changes apply immediately to {members} with the {role} role.", { members: t(countKey(members, "1 member", "{count} members"), { count: count(members, language) }), role: roleName })
            : t("These permissions apply when someone is assigned the {role} role.", { role: roleName }) }}</AlertDialogDescription>
        </AlertDialogHeader>
        <p v-if="error" role="alert" class="mt-3 text-[13px] text-destructive">{{ error }}</p>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <Button variant="primary" :data-agent-confirm="`Changes workspace access for the ${role.name} role`" @click="save">{{ t("Save permissions") }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
