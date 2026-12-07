<script setup lang="ts">
import { FileText, Pin, Search } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Card } from "@/components/keyframery/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/keyframery/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { iso, NOW } from "../data"
import { date } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { mailText as plainText } from "../mail-data"
import { notePath } from "../notes"
import { useRouter } from "../router"
import { can, me, useStore } from "../store"
import NoteTitleDialog from "./NoteTitleDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const router = useRouter()
const language = useLanguage()
const t = useT()
const search = ref("")
const query = computed(() => search.value.trim().toLocaleLowerCase(language.value))
const rows = computed(() => state.notes
  .map((note) => {
    const text = plainText(note.body)
    const firstParagraph = note.body.match(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/i)?.[1] ?? ""
    return { note, text, preview: plainText(firstParagraph) || text, author: state.team.find((member) => member.id === note.authorId) }
  })
  .filter(({ note, text, author }) => [note.title, text, author?.name ?? "", ...note.tags].some((item) => item.toLocaleLowerCase(language.value).includes(query.value)))
  .sort((a, b) => Number(b.note.pinned) - Number(a.note.pinned) || b.note.updatedAt.localeCompare(a.note.updatedAt)))

function create(title: string) {
  const person = me(state)
  if (!person) return
  const at = iso(Math.max(Date.now(), NOW))
  const note = actions.createNote({ title, body: "<p></p>", authorId: person.id, createdAt: at, updatedAt: at, pinned: false, tags: [] })
  router.navigate(notePath(note.id))
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Notes')" :description="t('Handoffs, checklists and working documents.')">
      <template v-if="can(state, 'notes:write')" #actions><NoteTitleDialog :on-save="create" /></template>
    </PageHeader>
    <Card class="min-w-0 gap-0 py-0">
      <div class="border-b border-border px-3 py-3 sm:px-4">
        <InputGroup class="sm:max-w-72">
          <InputGroupAddon><Search v-bind="icon" /></InputGroupAddon>
          <InputGroupInput :aria-label="t('Search notes')" :placeholder="t('Search notes')" :value="search" @value-change="(value: string) => { search = value }" />
        </InputGroup>
      </div>
      <Empty v-if="!rows.length" class="min-h-52">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText v-bind="icon" /></EmptyMedia>
          <EmptyTitle>{{ query ? t("No notes found") : t("No notes yet") }}</EmptyTitle>
          <EmptyDescription>{{ query ? t("Try a title, word or tag.") : t("New documents appear here.") }}</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <Table v-else :aria-label="t('Notes')" class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:.75rem] sm:[--table-padding:1rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Document") }}</TableHead>
            <TableHead class="hidden w-[22%] text-start md:table-cell">{{ t("Author") }}</TableHead>
            <TableHead class="hidden w-[16%] text-start lg:table-cell">{{ t("Tags") }}</TableHead>
            <TableHead class="w-[7rem] text-end sm:w-36">{{ t("Updated") }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="{ note, preview, author } in rows" :key="note.id">
            <TableCell class="py-2">
              <div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground" aria-hidden="true">
                  <FileText v-bind="icon" />
                </span>
                <div class="min-w-0">
                  <div class="flex min-w-0 items-center gap-1.5">
                    <InlineLink :to="notePath(note.id)" class="block min-w-0 max-w-full">
                      <bdi class="block truncate">{{ note.title }}</bdi>
                    </InlineLink>
                    <span v-if="note.pinned" :title="t('Pinned')" class="shrink-0 text-muted-foreground">
                      <Pin :size="12" :stroke-width="1.75" aria-hidden="true" />
                      <span class="sr-only">{{ t("Pinned") }}</span>
                    </span>
                  </div>
                  <p class="flex min-w-0 text-[12px] text-muted-foreground">
                    <bdi class="min-w-0 truncate">{{ preview || t("Empty document") }}</bdi>
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell class="hidden md:table-cell">
              <span v-if="author" class="flex min-w-0 items-center gap-2"><PersonAvatar :person="author" /><bdi class="truncate">{{ author.name }}</bdi></span>
            </TableCell>
            <TableCell class="hidden lg:table-cell">
              <div class="flex flex-wrap gap-1"><Badge v-for="tag in note.tags" :key="tag" variant="outline">{{ tag }}</Badge></div>
            </TableCell>
            <TableCell class="text-end text-[12px] text-muted-foreground">
              <time :datetime="note.updatedAt">{{ date(note.updatedAt, language) }}</time>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </Card>
  </div>
</template>
