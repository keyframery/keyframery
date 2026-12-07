<script setup lang="ts">
import { CalendarClock, Send } from "@lucide/vue"
import type { ListAnnouncement } from "@ui-sdk/vue/combobox"
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxControl,
  ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxItemText, ComboboxList, ComboboxTrigger,
} from "@/components/keyframery/combobox"
import { Input } from "@/components/keyframery/input"
import { RichTextEditor } from "@/components/keyframery/rich-text-editor"
import { Textarea } from "@/components/keyframery/textarea"

import type { Post } from "../data"
import { frontdeskEditorLabels } from "../editor-strings"
import { ErrorPage } from "../errors"
import { count, localeForLanguage } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { icon, LabelledField, PageHeader, pageStack } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import { counted, fill } from "../team-strings"
import PostStatusBadge from "./PostStatusBadge.vue"
import ScheduleDialog from "./ScheduleDialog.vue"
import SearchPreview from "./SearchPreview.vue"
import { blogPath, plainText, POST_HEADINGS, postPath, postTags, readingMinutes, slugify } from "./post-data"

type PostDraft = Pick<Post, "title" | "slug" | "excerpt" | "body" | "tags">
type PostErrors = Partial<Record<keyof PostDraft | "save", string>>
const props = defineProps<{ id?: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const post = computed(() => props.id ? state.posts.find((row) => row.id === props.id) : undefined)
const saved = post.value
const draft = reactive<PostDraft>(saved ? { title: saved.title, slug: saved.slug, excerpt: saved.excerpt, body: saved.body, tags: saved.tags }
  : { title: "", slug: "", excerpt: "", body: "", tags: [] })
const slugTouched = ref(!!saved)
const errors = ref<PostErrors>({})
const scheduling = ref<Post | null>(null)
const form = ref<HTMLFormElement | null>(null)
let fallbackSlug: string | undefined
const getFallbackSlug = () => fallbackSlug ??= `post-${(props.id ?? crypto.randomUUID()).replace(/[^a-z0-9]/gi, "").slice(-8).toLowerCase()}`
const topics = computed(() => [...new Set<string>([...postTags, ...(post.value?.tags ?? [])])]
  .map((value) => ({ value, label: translate(language.value, value) })))
const announcement = computed(() => language.value === "en" ? undefined : (change: ListAnnouncement) => {
  if (change.type === "removed") return fill(t("{label} removed"), { label: change.label })
  if (change.loading) return t("Loading")
  if (!change.count) return t("No results")
  return counted(t, change.count, "{count} result", "{count} results")
})
const live = computed(() => post.value?.status === "published")
const scheduleRequested = computed(() => post.value?.status === "draft" && router.query.get("schedule") === "1")
function openRequestedSchedule() {
  if (!scheduleRequested.value || !post.value) return
  scheduling.value = post.value
  router.setQuery({ schedule: null }, { replace: true })
}
onMounted(openRequestedSchedule)
watch(scheduleRequested, openRequestedSchedule)
const editorLabels = computed(() => frontdeskEditorLabels(language.value, { emptyDocument: t("Write the post…") }))

function set<K extends keyof PostDraft>(key: K, value: PostDraft[K]) {
  draft[key] = value
  delete errors.value[key]
  if (key === "title") {
    if (!slugTouched.value) draft.slug = draft.title.trim() ? slugify(draft.title) || getFallbackSlug() : ""
    delete errors.value.slug
  }
  delete errors.value.save
}
function setSlug(value: string) {
  slugTouched.value = true
  set("slug", slugify(value) + (value.endsWith("-") ? "-" : ""))
}
function validate() {
  const next: PostErrors = {}
  if (!draft.title.trim()) next.title = t("Enter a title.")
  if ((draft.slug || draft.title.trim()) && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) next.slug = t("Use lowercase letters, numbers and single hyphens.")
  else if (state.posts.some((row) => row.slug === draft.slug && row.id !== post.value?.id)) next.slug = t("Another post already uses this address.")
  if (!draft.excerpt.trim()) next.excerpt = t("Write a one- or two-sentence excerpt.")
  else if (draft.excerpt.trim().length > 200) next.excerpt = t("Keep the excerpt under 200 characters.")
  if (plainText(draft.body).length < 20) next.body = t("Write the post before saving it.")
  errors.value = next
  if (!Object.keys(next).length) return true
  void nextTick(() => form.value?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] [contenteditable]")?.focus())
  return false
}
function save(intent: "save" | "publish" | "schedule") {
  if (!validate()) return
  const content = { title: draft.title.trim(), excerpt: draft.excerpt.trim(), body: draft.body, tags: draft.tags, slug: draft.slug || getFallbackSlug() }
  try {
    if (post.value) {
      if (intent === "publish") {
        actions.publishPost(post.value.id, undefined, content)
        router.navigate(postPath(post.value.id))
        return
      }
      const updated = actions.updatePost(post.value.id, content)
      if (intent === "schedule") scheduling.value = updated
      else router.navigate(postPath(post.value.id))
    } else {
      const created = actions.createPost(content)
      if (intent === "publish") actions.publishPost(created.id)
      if (intent === "schedule") router.navigate(`${postPath(created.id)}/edit?schedule=1`, { replace: true })
      else router.navigate(postPath(created.id))
    }
  } catch (error) {
    errors.value = { save: error instanceof Error ? error.message : t("Could not save this post.") }
  }
}
function closeSchedule() {
  const scheduled = scheduling.value
  scheduling.value = null
  if (scheduled) router.navigate(postPath(scheduled.id))
}
</script>

<template>
  <ErrorPage v-if="id && !post" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: post ? postPath(post.id) : blogPath, label: post?.title ?? t('Blog') }"
      :title="t(post ? 'Edit post' : 'Create post')" :description="post?.title ?? t('Write an update or a guide for clinic teams.')">
      <template v-if="post" #badges><PostStatusBadge :status="post.status" /></template>
    </PageHeader>
    <form ref="form" novalidate class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]" @submit.prevent="save('save')">
      <Card class="min-w-0">
        <CardHeader><CardTitle>
          <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
          {{ t("Post") }}
        </CardTitle></CardHeader>
        <CardContent class="flex flex-col gap-4">
          <LabelledField :label="t('Title')" name="title" :error="errors.title">
            <Input name="title" :value="draft.title" dir="auto" :placeholder="t('e.g. Set holiday hours before the end of the year')" @input="set('title', ($event.target as HTMLInputElement).value)" />
          </LabelledField>
          <LabelledField :label="t('Address')" name="slug" :error="errors.slug" :hint="t('The last part of the post’s link.')">
            <div class="flex min-w-0 items-center gap-2" dir="ltr">
              <span class="shrink-0 text-[13px] text-muted-foreground">/blog/</span>
              <Input name="slug" :value="draft.slug" :aria-invalid="!!errors.slug" dir="ltr" @input="setSlug(($event.target as HTMLInputElement).value)" />
            </div>
          </LabelledField>
          <LabelledField :label="t('Excerpt')" name="excerpt" :error="errors.excerpt"
            :hint="fill(t('{count} of 200 characters. Shown in lists and search results.'), { count: count(draft.excerpt.trim().length, language) })">
            <Textarea name="excerpt" :rows="2" :value="draft.excerpt" dir="auto" @input="set('excerpt', ($event.target as HTMLTextAreaElement).value)" />
          </LabelledField>
          <div class="flex min-w-0 flex-col gap-1.5" :data-invalid="errors.body ? '' : undefined">
            <div id="post-body-label" class="text-[13px] font-medium">{{ t("Body") }}</div>
            <RichTextEditor :label="t('Body')" :locale="localeForLanguage(language)" :dir="state.appearance.dir" layout="document" format="html"
              :heading-levels="POST_HEADINGS" :default-value="saved?.body ?? ''" counts="words" :labels="editorLabels"
              :invalid="!!errors.body" :described-by="errors.body ? 'post-body-error' : undefined"
              class="[--rich-text-editor-body-size:0.9375rem] [--rich-text-editor-min-height:22rem] [--rich-text-editor-inset:1.25rem]"
              @value-change="(value) => { if (typeof value === 'string') set('body', value) }" />
            <p v-if="errors.body" id="post-body-error" role="alert" class="text-xs text-destructive">{{ errors.body }}</p>
          </div>
        </CardContent>
      </Card>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)] lg:sticky lg:top-4">
        <Card>
          <CardHeader><CardTitle>
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            {{ t("Publishing") }}
          </CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-4 text-[13px]">
            <p class="text-muted-foreground">{{ live ? t("This post is live. Saving updates it for readers right away.")
              : post?.status === "scheduled" ? t("This post is scheduled. Saving keeps its schedule.")
              : t("Drafts are visible to your team only.") }}</p>
            <div class="flex flex-col gap-2">
              <span class="font-medium">{{ t("Topics") }}</span>
              <Combobox :announcement="announcement" multiple :value="draft.tags" auto-highlight @value-change="(value: string[] | null) => set('tags', value ?? [])">
                <ComboboxControl>
                  <ComboboxChips>
                    <ComboboxChip v-for="tag in draft.tags" :key="tag" :value="tag">
                      <bdi>{{ translate(language, tag) }}</bdi>
                      <ComboboxChipRemove :aria-label="fill(t('Remove topic {name}'), { name: translate(language, tag) })" />
                    </ComboboxChip>
                    <ComboboxInput :aria-label="t('Topics')" :placeholder="t('Add topics')" />
                  </ComboboxChips>
                  <ComboboxTrigger :aria-label="t('Show topics')" />
                </ComboboxControl>
                <ComboboxContent align="start">
                  <ComboboxEmpty>{{ t("No results found.") }}</ComboboxEmpty>
                  <ComboboxList>
                    <ComboboxItem v-for="topic in topics" :key="topic.value" :value="topic.value" :label="topic.label">
                      <ComboboxItemText>{{ topic.label }}</ComboboxItemText><ComboboxItemIndicator />
                    </ComboboxItem>
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>
            <p class="text-muted-foreground tabular-nums">{{ counted(t, readingMinutes(draft.body), "{count} min read", "{count} min read") }}</p>
            <p v-if="errors.save" role="alert" class="text-destructive">{{ errors.save }}</p>
          </CardContent>
          <CardFooter class="flex-col items-stretch gap-2 border-t border-border pt-4">
            <Button v-if="live" type="submit" variant="primary" :data-agent-confirm="`Updates the published post “${draft.title.trim() || post?.title}” for readers`">{{ t("Update post") }}</Button>
            <template v-else>
              <Button type="button" variant="primary" :data-agent-confirm="`Publishes “${draft.title.trim() || 'the post'}” now`" @click="save('publish')">
                <Send v-bind="icon" class="rtl:-scale-x-100" />{{ t("Publish now") }}
              </Button>
              <div class="grid grid-cols-2 gap-2">
                <Button type="submit">{{ t(post?.status === "scheduled" ? "Save" : "Save draft") }}</Button>
                <Button type="button" @click="save('schedule')"><CalendarClock v-bind="icon" />{{ t("Schedule…") }}</Button>
              </div>
            </template>
          </CardFooter>
        </Card>
        <SearchPreview :post="draft" />
      </div>
    </form>
    <ScheduleDialog v-if="scheduling" :post="scheduling" @close="closeSchedule" />
  </div>
</template>
