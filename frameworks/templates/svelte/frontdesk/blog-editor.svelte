<script lang="ts">
  import { CalendarClock, Send } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import {
    Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxControl,
    ComboboxEmpty, ComboboxInput, ComboboxItems, ComboboxList, ComboboxTrigger,
  } from "$lib/components/keyframery/combobox"
  import { Input } from "$lib/components/keyframery/input"
  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { blogPath, plainText, postHeadings, postPath, postTags, readingMinutes, slugify } from "./blog-kit"
  import PostStatusBadge from "./blog-post-status.svelte"
  import ScheduleDialog from "./blog-schedule.svelte"
  import SearchPreview from "./blog-search-preview.svelte"
  import type { Post } from "./data"
  import { ErrorPage } from "./errors"
  import { frontdeskEditorLabels } from "./editor-strings"
  import { count, localeForLanguage } from "./format"
  import { translate, useLanguage, useListAnnouncement, useT } from "./i18n"
  import { icon, LabelledField, PageHeader, pageStack } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { counted, fill } from "./team-strings"

  type PostDraft = Pick<Post, "title" | "slug" | "excerpt" | "body" | "tags">
  type PostErrors = Partial<Record<keyof PostDraft | "save", string>>

  let { id }: { id?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const announcement = useListAnnouncement()
  let post = $derived(id ? store.state.posts.find((row) => row.id === id) : undefined)
  const initial = untrack(() => post)
  let draft = $state.raw<PostDraft>(initial
    ? { title: initial.title, slug: initial.slug, excerpt: initial.excerpt, body: initial.body, tags: initial.tags }
    : { title: "", slug: "", excerpt: "", body: "", tags: [] })
  let slugTouched = $state(!!initial)
  let errors = $state.raw<PostErrors>({})
  let scheduling = $state.raw<Post | null>(null)
  let form = $state<HTMLFormElement>()
  let fallbackSlug = untrack(() => id ? `post-${id.replace(/[^a-z0-9]/gi, "").slice(-8).toLowerCase()}` : "")
  let topics = $derived([...new Set<string>([...postTags, ...(post?.tags ?? [])])].map((value) => ({ value, label: translate(language(), value) })))
  let live = $derived(post?.status === "published")

  $effect(() => {
    if (post?.status !== "draft" || router.query.get("schedule") !== "1") return
    scheduling = post
    router.setQuery({ schedule: null }, { replace: true })
  })

  function fallback() {
    fallbackSlug ||= `post-${crypto.randomUUID().replaceAll("-", "").slice(-8)}`
    return fallbackSlug
  }

  function set<K extends keyof PostDraft>(key: K, value: PostDraft[K]) {
    draft = {
      ...draft,
      [key]: value,
      ...(key === "title" && !slugTouched ? { slug: String(value).trim() ? slugify(String(value)) || fallback() : "" } : {}),
    }
    errors = { ...errors, [key]: undefined, ...(key === "title" ? { slug: undefined } : {}), save: undefined }
  }

  function validate() {
    const next: PostErrors = {}
    if (!draft.title.trim()) next.title = t("Enter a title.")
    if ((draft.slug || draft.title.trim()) && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) next.slug = t("Use lowercase letters, numbers and single hyphens.")
    else if (store.state.posts.some((row) => row.slug === draft.slug && row.id !== post?.id)) next.slug = t("Another post already uses this address.")
    if (!draft.excerpt.trim()) next.excerpt = t("Write a one- or two-sentence excerpt.")
    else if (draft.excerpt.trim().length > 200) next.excerpt = t("Keep the excerpt under 200 characters.")
    if (plainText(draft.body).length < 20) next.body = t("Write the post before saving it.")
    errors = next
    if (Object.keys(next).length) requestAnimationFrame(() => form?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] [contenteditable]")?.focus())
    return !Object.keys(next).length
  }

  function save(intent: "save" | "publish" | "schedule") {
    if (!validate()) return
    const content = { title: draft.title.trim(), excerpt: draft.excerpt.trim(), body: draft.body, tags: draft.tags, slug: draft.slug || fallback() }
    try {
      if (post) {
        if (intent === "publish") {
          store.actions.publishPost(post.id, undefined, content)
          router.navigate(postPath(post.id))
          return
        }
        const saved = store.actions.updatePost(post.id, content)
        if (intent === "schedule") scheduling = saved
        else router.navigate(postPath(post.id))
      } else {
        const created = store.actions.createPost(content)
        if (intent === "publish") store.actions.publishPost(created.id)
        if (intent === "schedule") router.navigate(`${postPath(created.id)}/edit?schedule=1`, { replace: true })
        else router.navigate(postPath(created.id))
      }
    } catch (error) {
      errors = { save: error instanceof Error ? error.message : t("Could not save this post.") }
    }
  }

  function closeSchedule() {
    const scheduled = scheduling
    scheduling = null
    if (scheduled) router.navigate(postPath(scheduled.id))
  }
</script>

{#if id && !post}
  <ErrorPage code="404" />
{:else}
  {#snippet badges()}{#if post}<PostStatusBadge status={post.status} />{/if}{/snippet}
  <div class={pageStack}>
    <PageHeader back={{ to: post ? postPath(post.id) : blogPath, label: post ? post.title : t("Blog") }}
      title={post ? t("Edit post") : t("Create post")} badges={post ? badges : undefined}
      description={post ? post.title : t("Write an update or a guide for clinic teams.")} />
    <form bind:this={form} novalidate onsubmit={(event) => { event.preventDefault(); save("save") }}
      class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <Card class="min-w-0">
        <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Post")}</h2>{/snippet}</CardTitle></CardHeader>
        <CardContent class="flex flex-col gap-4">
          <LabelledField label={t("Title")} name="title" error={errors.title}>
            <Input name="title" value={draft.title} oninput={(event) => set("title", event.currentTarget.value)}
              dir="auto" placeholder={t("e.g. Set holiday hours before the end of the year")} />
          </LabelledField>
          <LabelledField label={t("Address")} name="slug" error={errors.slug} hint={t("The last part of the post’s link.")}>
            <div class="flex min-w-0 items-center gap-2" dir="ltr">
              <span class="shrink-0 text-[13px] text-muted-foreground">/blog/</span>
              <Input name="slug" value={draft.slug} aria-invalid={!!errors.slug} dir="ltr" oninput={(event) => {
                slugTouched = true
                const value = event.currentTarget.value
                set("slug", slugify(value) + (value.endsWith("-") ? "-" : ""))
              }} />
            </div>
          </LabelledField>
          <LabelledField label={t("Excerpt")} name="excerpt" error={errors.excerpt}
            hint={fill(t("{count} of 200 characters. Shown in lists and search results."), { count: count(draft.excerpt.trim().length, language()) })}>
            <Textarea name="excerpt" rows={2} value={draft.excerpt} dir="auto" oninput={(event) => set("excerpt", event.currentTarget.value)} />
          </LabelledField>
          <div class="flex min-w-0 flex-col gap-1.5" data-invalid={errors.body ? "" : undefined}>
            <div id="post-body-label" class="text-[13px] font-medium">{t("Body")}</div>
            <RichTextEditor label={t("Body")} locale={localeForLanguage(language())} dir={store.state.appearance.dir} layout="document" format="html" headingLevels={postHeadings}
              defaultValue={initial?.body ?? ""} onValueChange={(value) => { if (typeof value === "string") set("body", value) }}
              counts="words" labels={frontdeskEditorLabels(language(), { emptyDocument: t("Write the post…") })} invalid={!!errors.body} describedBy={errors.body ? "post-body-error" : undefined}
              class="[--rich-text-editor-body-size:0.9375rem] [--rich-text-editor-min-height:22rem] [--rich-text-editor-inset:1.25rem]" />
            {#if errors.body}<p id="post-body-error" role="alert" class="text-xs text-destructive">{errors.body}</p>{/if}
          </div>
        </CardContent>
      </Card>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)] lg:sticky lg:top-4">
        <Card>
          <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Publishing")}</h2>{/snippet}</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-4 text-[13px]">
            <p class="text-muted-foreground">{live ? t("This post is live. Saving updates it for readers right away.")
              : post?.status === "scheduled" ? t("This post is scheduled. Saving keeps its schedule.")
              : t("Drafts are visible to your team only.")}</p>
            <div class="flex flex-col gap-2">
              <span class="font-medium">{t("Topics")}</span>
              <Combobox announcement={announcement()} multiple value={draft.tags} onValueChange={(value) => set("tags", value ?? [])} items={topics} autoHighlight>
                <ComboboxControl>
                  <ComboboxChips>
                    {#each draft.tags as tag (tag)}
                      {@const label = translate(language(), tag)}
                      <ComboboxChip value={tag}><bdi>{label}</bdi><ComboboxChipRemove aria-label={fill(t("Remove topic {name}"), { name: label })} /></ComboboxChip>
                    {/each}
                    <ComboboxInput aria-label={t("Topics")} placeholder={t("Add topics")} />
                  </ComboboxChips>
                  <ComboboxTrigger aria-label={t("Show topics")} />
                </ComboboxControl>
                <ComboboxContent align="start">
                  <ComboboxEmpty>{t("No results found.")}</ComboboxEmpty>
                  <ComboboxList>{#snippet children(list)}<ComboboxItems items={list.items} />{/snippet}</ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>
            <p class="text-muted-foreground tabular-nums">{counted(t, readingMinutes(draft.body), "{count} min read", "{count} min read")}</p>
            {#if errors.save}<p role="alert" class="text-destructive">{errors.save}</p>{/if}
          </CardContent>
          <CardFooter class="flex-col items-stretch gap-2 border-t border-border pt-4">
            {#if live}
              <Button type="submit" variant="primary" data-agent-confirm={`Updates the published post “${draft.title.trim() || post?.title}” for readers`}>{t("Update post")}</Button>
            {:else}
              <Button type="button" variant="primary" data-agent-confirm={`Publishes “${draft.title.trim() || "the post"}” now`} onclick={() => save("publish")}>
                <Send {...icon} class="rtl:-scale-x-100" />{t("Publish now")}
              </Button>
              <div class="grid grid-cols-2 gap-2">
                <Button type="submit">{post?.status === "scheduled" ? t("Save") : t("Save draft")}</Button>
                <Button type="button" onclick={() => save("schedule")}><CalendarClock {...icon} />{t("Schedule…")}</Button>
              </div>
            {/if}
          </CardFooter>
        </Card>
        <SearchPreview post={draft} />
      </div>
    </form>
    {#if scheduling}<ScheduleDialog post={scheduling} close={closeSchedule} />{/if}
  </div>
{/if}
