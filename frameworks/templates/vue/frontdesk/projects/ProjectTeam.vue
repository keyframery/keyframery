<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Project } from "../data"
import { useT } from "../i18n"
import { PersonAvatar } from "../kit"
import { useProjectsT } from "../projects-strings"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ project: Project }>()
const t = useProjectsT()
const ui = useT()
const { state } = useStore()
const members = computed(() => state.team.filter(({ id }) => props.project.memberIds.includes(id)))
</script>

<template>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ ui("Team") }}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <ul v-if="members.length" class="divide-y divide-border">
        <li v-for="person in members" :key="person.id" class="flex items-center gap-3 py-2.5">
          <PersonAvatar :person="person" size="md" />
          <div class="min-w-0 flex-1">
            <bdi class="block truncate font-medium">{{ person.name }}</bdi>
            <bdi class="block truncate text-xs text-muted-foreground">{{ person.title }}</bdi>
          </div>
          <Badge v-if="person.id === project.leadId" variant="outline">{{ t("Project lead") }}</Badge>
        </li>
      </ul>
      <p v-else class="text-muted-foreground">{{ t("No team members in this project") }}</p>
    </CardContent>
  </Card>
</template>
