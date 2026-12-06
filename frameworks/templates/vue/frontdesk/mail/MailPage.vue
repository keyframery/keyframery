<script setup lang="ts">
import { Archive, MailOpen, Paperclip, PenLine } from "@lucide/vue"
import { computed, mergeProps, onMounted, ref, watch } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Input } from "@/components/keyframery/input"
import { Item } from "@/components/keyframery/item"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"
import { cn } from "@/lib/utils"

import { ErrorPage } from "../errors"
import { count, localeForLanguage } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { Choice, icon, PageHeader, pageStack, PersonAvatar } from "../kit"
import { folderIcons, folderNames, inFolder, mailPath, useMailPeople, type MailDestination, type MailRemoval } from "../mail"
import { MailCompose, type ComposeMail } from "../mail-compose"
import { counterpart, inMailbox, mailboxFolder, mailText, visibleAddresses } from "../mail-data"
import { linkProps, useRouter } from "../router"
import { can, me, useStore } from "../store"
import MailActions from "./MailActions.vue"
import MailLabelBadge from "./MailLabelBadge.vue"
import MailThreadView from "./MailThreadView.vue"
import StarMail from "./StarMail.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id?: string }>()
const router = useRouter()
const { state, actions } = useStore()
const t = useT()
const language = useLanguage()
const who = useMailPeople()
const email = computed(() => me(state)?.email)
const writable = computed(() => can(state, "mail:write"))
const mailbox = computed(() => state.mailThreads.filter((thread) => inMailbox(thread, email.value)))
const active = computed(() => mailbox.value.find((thread) => thread.id === props.id))
const label = computed(() => state.mailLabels.find((row) => row.id === router.query.get("label")))
const folder = computed(() => state.mailFolders.find((row) => row.id === router.query.get("folder"))?.id ?? (active.value ? mailboxFolder(active.value, email.value) : "inbox"))
const back = computed(() => mailPath(folder.value, label.value?.id))
const search = ref("")
const selected = ref<string[]>([])
const compose = ref<ComposeMail | null>(null)
const removing = ref<MailRemoval | null>(null)

onMounted(() => {
  watch(() => active.value?.id, () => {
    if (active.value?.unread) actions.markMailRead(active.value.id)
  }, { immediate: true })
})
watch([folder, () => label.value?.id, search], () => { selected.value = [] })

const query = computed(() => search.value.trim().toLocaleLowerCase(language.value))
const scopes = computed(() => mailbox.value.filter((thread) => label.value
  ? thread.labelIds.includes(label.value.id) && thread.folder !== "trash" && thread.folder !== "spam"
  : inFolder(thread, folder.value, email.value)))
// Search what this person can see: Bcc addresses only on messages they sent.
const list = computed(() => scopes.value.filter((thread) => !query.value || [
  thread.subject,
  ...thread.messages.flatMap((entry) => [
    ...visibleAddresses(entry, email.value).flatMap((address) => [address, who(address).name]),
    mailText(entry.body), ...entry.attachments.map((file) => file.name),
  ]),
].some((text) => text.toLocaleLowerCase(language.value).includes(query.value)))
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
const rows = computed(() => list.value.map((thread) => {
  const last = thread.messages.at(-1)
  return {
    thread,
    last,
    sender: who(counterpart(thread, email.value) ?? last?.from),
    tag: state.mailLabels.find((row) => thread.labelIds.includes(row.id)),
    checked: selected.value.includes(thread.id),
  }
}))
const visibleSelected = computed(() => rows.value.filter(({ checked }) => checked).map(({ thread }) => thread.id))
const everythingSelected = computed(() => list.value.length > 0 && visibleSelected.value.length === list.value.length)
const unread = computed(() => mailbox.value.filter((thread) => mailboxFolder(thread, email.value) === "inbox" && thread.unread).length)
const options = computed(() => [
  ...state.mailFolders.map((row) => ({ value: row.id, label: t(folderNames[row.id]) })),
  ...state.mailLabels.map((row) => ({ value: row.id, label: translate(language.value, row.name) })),
])
const date = computed(() => new Intl.DateTimeFormat(localeForLanguage(language.value), { month: "short", day: "numeric", timeZone: "UTC" }))

function chooseFolder(value: string) {
  const chosen = state.mailFolders.find((row) => row.id === value)
  router.navigate(chosen ? mailPath(chosen.id) : mailPath("inbox", value))
}

function move(ids: string[], target: MailDestination) {
  actions.moveMail(ids, target)
  selected.value = []
  if (props.id && ids.includes(props.id)) router.navigate(back.value)
}

function remove() {
  const request = removing.value
  if (!request) return
  if (request.permanent) actions.deleteMail(request.ids)
  else actions.moveMail(request.ids, "trash")
  selected.value = []
  removing.value = null
  if (props.id && request.ids.includes(props.id)) router.navigate(back.value)
}

function toggle(id: string, checked: boolean) {
  selected.value = checked ? [...new Set([...selected.value, id])] : selected.value.filter((value) => value !== id)
}

function save(id: string, nextFolder?: "drafts" | "sent") {
  compose.value = null
  router.navigate(nextFolder ? mailPath(nextFolder, undefined, id) : mailPath(folder.value, label.value?.id, id))
}
</script>

<template>
  <ErrorPage v-if="id && !active" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :title="t('Mail')" :back="active ? { to: back, label: t('Back to mail') } : undefined">
      <template v-if="active" #title><bdi class="wrap-anywhere">{{ active.subject || t("Untitled draft") }}</bdi></template>
      <template v-if="writable && !active" #actions>
        <Button variant="primary" @click="compose = { mode: 'Compose' }"><PenLine v-bind="icon" />{{ t("Compose") }}</Button>
      </template>
    </PageHeader>

    <div :class="cn(
      'grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[14px] border border-border bg-card md:grid-cols-[10.75rem_minmax(0,1fr)]',
      active && 'xl:grid-cols-[10.75rem_minmax(17rem,0.77fr)_minmax(0,1.45fr)]',
    )">
      <nav :aria-label="t('Mail folders')" class="hidden min-w-0 flex-col gap-4 border-e border-border bg-muted/20 p-2.5 md:flex">
        <ul class="flex flex-col gap-0.5">
          <li v-for="row in state.mailFolders" :key="row.id">
            <Item
              size="sm"
              :aria-current="!label && folder === row.id ? 'page' : undefined"
              :class="cn('min-w-0 gap-2 rounded-[8px] px-2 py-2 text-[13px]', !label && folder === row.id ? 'bg-accent font-semibold' : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground')"
            >
              <template #render="{ props: item, children }">
                <a v-bind="mergeProps(item, linkProps(router, mailPath(row.id)))"><component :is="children" /></a>
              </template>
              <component :is="folderIcons[row.id]" v-bind="icon" class="shrink-0" />
              <span class="min-w-0 flex-1 truncate">{{ t(folderNames[row.id]) }}</span>
              <bdi v-if="row.id === 'inbox' && unread > 0" class="text-[11px] font-medium tabular-nums">{{ count(unread, language) }}</bdi>
            </Item>
          </li>
        </ul>
        <div class="border-t border-border pt-3">
          <p class="px-2 pb-1 text-[11px] font-medium text-muted-foreground">{{ t("Labels") }}</p>
          <ul class="flex flex-col gap-0.5">
            <li v-for="row in state.mailLabels" :key="row.id">
              <Item
                size="sm"
                :aria-current="label?.id === row.id ? 'page' : undefined"
                :class="cn('min-w-0 gap-2 rounded-[8px] px-2 py-1.5 text-[13px]', label?.id === row.id ? 'bg-accent font-semibold' : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground')"
              >
                <template #render="{ props: item, children }">
                  <a v-bind="mergeProps(item, linkProps(router, mailPath('inbox', row.id)))"><component :is="children" /></a>
                </template>
                <span aria-hidden="true" class="mx-1 size-2 shrink-0 rounded-full" :style="{ backgroundColor: row.color }" />
                <span class="min-w-0 flex-1 truncate">{{ translate(language, row.name) }}</span>
              </Item>
            </li>
          </ul>
        </div>
      </nav>

      <section :aria-label="t('Conversations')" :class="cn(
        'flex h-[calc(100svh-11rem)] min-h-[31rem] min-w-0 flex-col',
        active && 'max-xl:hidden xl:border-e xl:border-border',
      )">
        <header class="flex flex-col gap-2.5 border-b border-border p-3">
          <div class="md:hidden">
            <Choice :label="t('Mail folders')" :value="label?.id ?? folder" :options="options" @change="chooseFolder" />
          </div>
          <div class="flex min-w-0 flex-wrap items-center gap-2 md:gap-3">
            <h2 class="me-auto text-[14px] font-semibold max-md:sr-only">{{ label ? translate(language, label.name) : t(folderNames[folder]) }}</h2>
            <Input v-model:value="search" :aria-label="t('Search mail')" :placeholder="t('Search mail')" type="search" class="min-w-[9rem] flex-1 md:max-w-64" />
          </div>
          <div v-if="visibleSelected.length" class="flex flex-wrap items-center gap-1.5" role="group" :aria-label="t('Conversation actions')">
            <span class="me-auto text-xs text-muted-foreground" role="status">{{ t("{count} selected").replace("{count}", count(visibleSelected.length, language)) }}</span>
            <Button size="sm" variant="ghost" @click="selected = []">{{ t("Clear selection") }}</Button>
            <Button v-if="folder !== 'trash' && folder !== 'archive' && folder !== 'drafts'" size="sm" data-agent-confirm="Archives the selected conversations" @click="move(visibleSelected, 'archive')"><Archive v-bind="icon" />{{ t("Archive") }}</Button>
            <MailActions :folder="folder" :ids="visibleSelected" bulk @move="move" @remove="removing = $event" />
          </div>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <Table v-if="rows.length" :aria-label="t('Conversations')" class="w-full table-fixed [--table-padding:0.65rem]">
            <TableHeader class="bg-muted/25">
              <TableRow>
                <TableHead v-if="writable" class="w-10! ps-3! pe-0!">
                  <Checkbox :aria-label="t('Select all conversations')" :checked="visibleSelected.length > 0 && !everythingSelected ? 'indeterminate' : everythingSelected" @checked-change="(checked) => selected = checked === true ? list.map((thread) => thread.id) : []" />
                </TableHead>
                <TableHead class="text-start">{{ t("Conversation") }}</TableHead>
                <TableHead v-if="writable" class="w-11 pe-2"><span class="sr-only">{{ t("Star") }}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="{ thread, last, sender, tag, checked } in rows" :key="thread.id" :selected="checked || thread.id === id" class="focus-within:bg-accent/60">
                <TableCell v-if="writable" class="w-10! ps-3! pe-0!">
                  <Checkbox :aria-label="`${t('Select conversation')}: ${thread.subject || t('Untitled draft')}`" :checked="checked" @checked-change="(next) => toggle(thread.id, next === true)" />
                </TableCell>
                <TableCell class="p-0!">
                  <Item
                    size="sm"
                    :aria-current="thread.id === id ? 'page' : undefined"
                    class="min-w-0 gap-2.5 rounded-none px-2.5 py-2.5 outline-offset-[-2px] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <template #render="{ props: item, children }">
                      <a v-bind="mergeProps(item, linkProps(router, mailPath(folder, label?.id, thread.id)))"><component :is="children" /></a>
                    </template>
                    <span v-if="!active" class="shrink-0 max-sm:hidden"><PersonAvatar :person="sender" size="md" /></span>
                    <span :class="cn(
                      'grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5',
                      !active && 'xl:grid-cols-[minmax(0,0.7fr)_minmax(0,2fr)_auto] xl:items-center xl:gap-x-4',
                    )">
                      <span class="flex min-w-0 items-center gap-1.5">
                        <template v-if="thread.unread">
                          <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-[var(--chart-1)]" />
                          <span class="sr-only">{{ t("Unread") }}</span>
                        </template>
                        <bdi :class="cn('min-w-0 truncate text-[13px]', thread.unread ? 'font-semibold' : 'font-medium')">{{ sender.name }}</bdi>
                      </span>
                      <span :class="cn('col-start-2 row-start-1 flex shrink-0 items-center gap-1.5', !active && 'xl:col-start-3 xl:w-[4.25rem] xl:justify-end')">
                        <Paperclip v-if="last?.attachments.length" v-bind="icon" :size="13" class="text-muted-foreground" />
                        <time :datetime="thread.updatedAt" class="text-[11px] text-muted-foreground"><bdi>{{ date.format(new Date(thread.updatedAt)) }}</bdi></time>
                      </span>
                      <span :class="cn('col-span-2 flex min-w-0 flex-col gap-0.5', !active && 'xl:col-span-1 xl:col-start-2 xl:row-start-1')">
                        <span class="flex min-w-0 items-center gap-1.5">
                          <bdi :class="cn('min-w-0 truncate text-[13px]', thread.unread && 'font-semibold')">{{ thread.subject || t("Untitled draft") }}</bdi>
                          <span v-if="!active && tag" class="max-w-28 max-sm:hidden"><MailLabelBadge :label="tag" /></span>
                        </span>
                        <bdi class="truncate text-[12px] text-muted-foreground">{{ last && mailText(last.body) }}</bdi>
                      </span>
                    </span>
                  </Item>
                </TableCell>
                <TableCell v-if="writable" class="pe-2 ps-0"><StarMail :thread="thread" /></TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <Empty v-else class="min-h-64">
            <EmptyHeader>
              <EmptyMedia variant="icon"><MailOpen v-bind="icon" /></EmptyMedia>
              <EmptyTitle>{{ t(query ? "No matching conversations" : "No conversations here yet") }}</EmptyTitle>
              <EmptyDescription v-if="query">{{ t("Try another name, subject, or word from a message.") }}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </section>

      <MailThreadView v-if="active" :key="active.id" :thread="active" @compose="compose = $event" @move="move" @remove="removing = $event" />
    </div>

    <MailCompose v-if="compose" :initial="compose" @close="compose = null" @save="save" />
    <AlertDialog v-if="removing" open @open-change="(open) => { if (!open) removing = null }">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogTitle>{{ t(removing.permanent ? "Delete permanently" : "Move to trash") }}</AlertDialogTitle>
        <AlertDialogDescription>{{ t(removing.permanent ? "Permanently delete the selected conversations?" : "You can restore these conversations from Trash.") }}</AlertDialogDescription>
        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" :data-agent-confirm="removing.permanent ? 'Permanently deletes the selected conversations' : 'Moves the selected conversations to Trash'" @click="remove">
            {{ t(removing.permanent ? "Delete permanently" : "Move to trash") }}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
