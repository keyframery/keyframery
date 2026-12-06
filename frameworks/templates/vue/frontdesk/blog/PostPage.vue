<script setup lang="ts">
import { CalendarClock, Ellipsis, Pencil, Send, Trash2, Undo2 } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { RichTextEditor, RichTextEditorViewport } from "@/components/keyframery/rich-text-editor"

import { useDashboardFormat } from "../dashboard-widgets"
import { frontdeskEditorLabels } from "../editor-strings"
import { ErrorPage } from "../errors"
import { localeForLanguage, time } from "../format"
import { useT, type Message } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, toaster, useStore } from "../store"
import { counted, fill } from "../team-strings"
import PostStatusBadge from "./PostStatusBadge.vue"
import ScheduleDialog from "./ScheduleDialog.vue"
import SearchPreview from "./SearchPreview.vue"
import UnpublishDialog from "./UnpublishDialog.vue"
import { blogPath, plainText, POST_HEADINGS, postPath, readingMinutes } from "./post-data"

const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const post = computed(() => state.posts.find((row) => row.id === props.id || row.slug === props.id))
const editable = computed(() => can(state, "blog:write"))
const author = computed(() => state.team.find((member) => member.id === post.value?.authorId))
const minutes = computed(() => readingMinutes(post.value?.body ?? ""))
const scheduledDate = computed(() => {
  const at = post.value?.scheduledAt
  return at && `${format.date(at)}, ${time(at, t.language)} UTC`
})
const when = computed(() => {
  const row = post.value
  if (!row) return ""
  if (row.publishedAt) return fill(t("Published {date}"), { date: format.date(row.publishedAt) })
  if (scheduledDate.value) return fill(t("Scheduled for {date}"), { date: scheduledDate.value })
  return fill(t("Draft, edited {date}"), { date: format.date(row.updatedAt) })
})
const scheduling = ref(false)
const unpublishing = ref(false)
const deleting = ref(false)

function remove() {
  if (!post.value) return
  try {
    actions.deletePost(post.value.id)
    router.navigate(blogPath)
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not change this post."))
  }
}
</script>

<template>
  <ErrorPage v-if="!post" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: blogPath, label: t('Blog') }" :title="post.title">
      <template #badges><PostStatusBadge :status="post.status" /></template>
      <template #description>{{ author?.name }} · <bdi>{{ when }}</bdi> · {{ counted(t, minutes, "{count} min read", "{count} min read") }}</template>
      <template v-if="editable" #actions>
        <Button>
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${postPath(post!.id)}/edit`))"><component :is="children" /></a></template>
          <Pencil v-bind="icon" />{{ t("Edit") }}
        </Button>
        <Button v-if="post.status === 'draft'" @click="scheduling = true"><CalendarClock v-bind="icon" />{{ t("Schedule…") }}</Button>
        <Button v-if="post.status === 'published'" @click="unpublishing = true"><Undo2 v-bind="icon" />{{ t("Unpublish") }}</Button>
        <Button v-else variant="primary" :data-agent-confirm="`Publishes “${post.title}” now`" @click="actions.publishPost(post.id)">
          <Send v-bind="icon" class="rtl:-scale-x-100" />{{ t("Publish now") }}
        </Button>
        <Menu>
          <MenuTrigger :aria-label="t('More post actions')">
            <template #render="{ props }"><Button v-bind="props" size="icon" variant="ghost"><Ellipsis v-bind="icon" /></Button></template>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem v-if="post.status === 'scheduled'" value="unschedule" @click="unpublishing = true">{{ t("Cancel schedule") }}</MenuItem>
            <MenuItem v-if="post.status === 'scheduled'" value="reschedule" @click="scheduling = true">{{ t("Change schedule…") }}</MenuItem>
            <MenuItem value="delete" destructive @click="deleting = true"><Trash2 v-bind="icon" />{{ t("Delete post") }}</MenuItem>
          </MenuContent>
        </Menu>
      </template>
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <Card class="min-w-0">
        <template #render="{ props, children }"><article v-bind="props" :aria-label="post!.title"><component :is="children" /></article></template>
        <CardContent class="flex flex-col gap-5 py-2 sm:px-8 sm:py-4">
          <RichTextEditor read-only :dir="state.appearance.dir" :label="t('Post body')" format="html" :value="post.body" layout="document"
            :heading-levels="POST_HEADINGS" :locale="localeForLanguage(t.language)" :labels="frontdeskEditorLabels(t.language)"
            class="border-0! [--rich-text-editor-surface:transparent] [--rich-text-editor-measure:68ch]">
            <RichTextEditorViewport class="p-0! wrap-anywhere" v-slot="{ state: { ready } }">
              <p v-if="!ready">{{ plainText(post.body) }}</p>
            </RichTextEditorViewport>
          </RichTextEditor>
          <div v-if="post.tags.length" class="flex flex-wrap gap-1.5 border-t border-border pt-4">
            <Badge v-for="tag in post.tags" :key="tag" variant="outline">{{ t(tag as Message) }}</Badge>
          </div>
        </CardContent>
      </Card>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Card class="min-w-0">
          <CardHeader><CardTitle>
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            {{ t("Details") }}
          </CardTitle></CardHeader>
          <CardContent>
            <dl class="grid gap-3 text-[13px]">
              <div class="grid min-w-0 grid-cols-[minmax(6.5rem,40%)_minmax(0,1fr)] items-baseline gap-3">
                <dt class="text-muted-foreground">{{ t("Status") }}</dt><dd class="min-w-0 font-medium wrap-anywhere"><PostStatusBadge :status="post.status" /></dd>
              </div>
              <div class="grid min-w-0 grid-cols-[minmax(6.5rem,40%)_minmax(0,1fr)] items-baseline gap-3">
                <dt class="text-muted-foreground">{{ t("Author") }}</dt><dd class="min-w-0 font-medium wrap-anywhere">
                  <span v-if="author" class="flex min-w-0 items-center gap-2"><PersonAvatar :person="author" /><InlineLink :to="`/profiles/user/${encodeURIComponent(author.id)}`">{{ author.name }}</InlineLink></span>
                  <template v-else>—</template>
                </dd>
              </div>
              <template v-for="([label, value]) in [[t('Published'), post.publishedAt && format.date(post.publishedAt)], [t('Goes live'), scheduledDate], [t('Created'), format.date(post.createdAt)], [t('Updated'), format.date(post.updatedAt)]]" :key="label">
                <div v-if="value" class="grid min-w-0 grid-cols-[minmax(6.5rem,40%)_minmax(0,1fr)] items-baseline gap-3">
                  <dt class="text-muted-foreground">{{ label }}</dt><dd class="min-w-0 font-medium wrap-anywhere"><bdi>{{ value }}</bdi></dd>
                </div>
              </template>
            </dl>
          </CardContent>
        </Card>
        <SearchPreview :post="post" />
      </div>
    </div>
    <ScheduleDialog v-if="scheduling" :post="post" @close="scheduling = false" />
    <UnpublishDialog v-model:open="unpublishing" :post="post" />
    <AlertDialog v-model:open="deleting">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ fill(t("Delete {title}?"), { title: post.title }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t(post.status === "published" ? "The post comes down for readers and is removed for good. It can’t be undone." : "The post is removed for good. It can’t be undone.") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" :data-agent-confirm="`Deletes the post “${post.title}”`" @click="remove">{{ t("Delete post") }}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
