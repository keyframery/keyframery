<script setup lang="ts">
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { WorkspaceFile } from "../data"
import { localeForLanguage } from "../format"
import { useLanguage, useT } from "../i18n"
import { InlineLink } from "../kit"
import { ProjectDate } from "../projects-kit"
import { useProjectsT } from "../projects-strings"
import { linkProps, useRouter } from "../router"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ files: WorkspaceFile[]; folderId?: string }>()
const t = useProjectsT()
const ui = useT()
const router = useRouter()
const language = useLanguage()
const size = computed(() => new Intl.NumberFormat(localeForLanguage(language.value), { style: "unit", unit: "kilobyte", maximumFractionDigits: 1 }))
const folderPath = computed(() => props.folderId && `/files/folders/${encodeURIComponent(props.folderId)}`)
</script>

<template>
  <Card class="min-w-0 gap-3">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ ui("Files") }}
      </CardTitle>
      <CardAction v-if="folderPath && router.canOpen(folderPath)">
        <Button size="sm" class="max-sm:px-2">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, folderPath!))"><component :is="children" /></a></template>
          {{ t("Open project folder") }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      <Table v-if="files.length" :aria-label="ui('Files')" class="w-full table-fixed [--table-padding:0.375rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Name") }}</TableHead>
            <TableHead class="w-20 text-start sm:w-32">{{ t("Size") }}</TableHead>
            <TableHead class="hidden w-32 text-start sm:table-cell">{{ t("Updated") }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="file in files" :key="file.id">
            <TableCell class="py-2">
              <InlineLink :to="`/files/${encodeURIComponent(file.id)}`" class="block whitespace-normal text-start wrap-anywhere"><bdi>{{ file.name }}</bdi></InlineLink>
              <span class="block text-xs text-muted-foreground sm:hidden"><ProjectDate :value="file.updatedAt" /></span>
            </TableCell>
            <TableCell class="text-muted-foreground"><bdi>{{ size.format(file.size / 1000) }}</bdi></TableCell>
            <TableCell class="hidden text-muted-foreground sm:table-cell"><ProjectDate :value="file.updatedAt" /></TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p v-else class="text-muted-foreground">{{ t("No files in this project") }}</p>
    </CardContent>
  </Card>
</template>
