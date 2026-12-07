<script setup lang="ts">
import { Plus, Shield } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"

import { count } from "../format"
import { translate, useLanguage } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PeopleStack } from "../kit"
import { countKey, usePeopleLabel, usePeopleT } from "../people-strings"
import { can, useStore } from "../store"
import RoleEditorDialog from "./RoleEditorDialog.vue"

const { state } = useStore()
const t = usePeopleT()
const label = usePeopleLabel()
const language = useLanguage()
const creating = ref(false)
const allowed = computed(() => can(state, "team:write"))
const roles = computed(() => state.roles.map((role) => ({ role, members: state.team.filter((member) => member.role === role.id) })))
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Roles & permissions')" :description="t('Manage what teammates can see and change in the workspace.')">
      <template v-if="allowed" #actions>
        <Button variant="primary" @click="creating = true"><Plus v-bind="icon" />{{ t("Create role") }}</Button>
      </template>
    </PageHeader>
    <div class="grid gap-[var(--fd-gap)] sm:grid-cols-2 xl:grid-cols-3">
      <Card v-for="{ role, members } in roles" :key="role.id" class="gap-4">
        <CardHeader class="gap-1.5">
          <div class="mb-2 flex items-center justify-between gap-3">
            <span class="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border/70"><Shield v-bind="icon" /></span>
            <Badge variant="outline">{{ t(role.builtIn ? "Built-in" : "Custom") }}</Badge>
          </div>
          <CardTitle>
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            <InlineLink :to="`/team/roles/${encodeURIComponent(role.id)}`" class="text-[15px]">{{ translate(language, role.name) }}</InlineLink>
          </CardTitle>
          <CardDescription class="min-h-10">
            <bdi v-if="role.description">{{ label(role.description) }}</bdi>
            <template v-else>{{ t(countKey(role.permissions.length, "1 permission", "{count} permissions"), { count: count(role.permissions.length, language) }) }}</template>
          </CardDescription>
        </CardHeader>
        <CardFooter class="mt-auto flex min-h-11 justify-between gap-3 border-t border-border/70 pt-4">
          <PeopleStack :people="members" :limit="4" />
          <p class="ms-auto text-xs tabular-nums text-muted-foreground">{{ t(countKey(members.length, "1 member", "{count} members"), { count: count(members.length, language) }) }}</p>
        </CardFooter>
      </Card>
    </div>
    <RoleEditorDialog v-if="creating && allowed" @close="creating = false" />
  </div>
</template>
