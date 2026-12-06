"use client"

import { CalendarClock, Ellipsis, Pencil, Send, Trash2, Undo2 } from "lucide-react"
import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { RichTextEditor, RichTextEditorViewport } from "@/components/ui/rich-text-editor"
import { Textarea } from "@/components/ui/textarea"
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxControl,
  ComboboxEmpty, ComboboxInput, ComboboxItems, ComboboxList, ComboboxTrigger,
} from "@/components/ui/combobox"

import {
  blogPath, plainText, PostStatusBadge, postPath, postTags, readingMinutes, ScheduleDialog, slugify, UnpublishDialog,
} from "./blog-kit"
import type { Post } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import { frontdeskEditorLabels } from "./editor-strings"
import { ErrorPage } from "./errors"
import { count, localeForLanguage, time } from "./format"
import type { Message } from "./i18n"
import { translate, useLanguage, useListAnnouncement, useT } from "./i18n"
import { icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter } from "./router"
import { can, toaster, useStore } from "./store"
import { Fact, Facts, Section } from "./team-kit"
import { counted, fill } from "./team-strings"

/* ------------------------------------------------------------------ reading a post */

export function PostPage({ id }: { id: string }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const [scheduling, setScheduling] = React.useState(false)
  const [unpublishing, setUnpublishing] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const post = state.posts.find((row) => row.id === id || row.slug === id)
  if (!post) return <ErrorPage code="404" />

  const editable = can(state, "blog:write")
  const author = state.team.find((member) => member.id === post.authorId)
  const minutes = readingMinutes(post.body)
  const scheduledDate = post.scheduledAt && `${format.date(post.scheduledAt)}, ${time(post.scheduledAt, t.language)} UTC`
  const when = post.publishedAt
    ? fill(t("Published {date}"), { date: format.date(post.publishedAt) })
    : scheduledDate ? fill(t("Scheduled for {date}"), { date: scheduledDate })
    : fill(t("Draft, edited {date}"), { date: format.date(post.updatedAt) })

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: blogPath, label: t("Blog") }}
        title={post.title}
        badges={<PostStatusBadge status={post.status} />}
        description={<>{author?.name} · <bdi>{when}</bdi> · {counted(t, minutes, "{count} min read", "{count} min read")}</>}
        actions={editable && <>
          <Button render={<a {...linkProps(router, `${postPath(post.id)}/edit`)} />}><Pencil {...icon} />{t("Edit")}</Button>
          {post.status === "draft" && <Button onClick={() => setScheduling(true)}><CalendarClock {...icon} />{t("Schedule…")}</Button>}
          {post.status === "published"
            ? <Button onClick={() => setUnpublishing(true)}><Undo2 {...icon} />{t("Unpublish")}</Button>
            : <Button variant="primary" data-agent-confirm={`Publishes “${post.title}” now`} onClick={() => actions.publishPost(post.id)}><Send {...icon} className="rtl:-scale-x-100" />{t("Publish now")}</Button>}
          <Menu>
            <MenuTrigger aria-label={t("More post actions")} render={<Button size="icon" variant="ghost" />}><Ellipsis {...icon} /></MenuTrigger>
            <MenuContent align="end">
              {post.status === "scheduled" && <MenuItem value="unschedule" onClick={() => setUnpublishing(true)}>{t("Cancel schedule")}</MenuItem>}
              {post.status === "scheduled" && <MenuItem value="reschedule" onClick={() => setScheduling(true)}>{t("Change schedule…")}</MenuItem>}
              <MenuItem value="delete" destructive onClick={() => setDeleting(true)}><Trash2 {...icon} />{t("Delete post")}</MenuItem>
            </MenuContent>
          </Menu>
        </>}
      />

      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <Card className="min-w-0" render={<article aria-label={post.title} />}>
          <CardContent className="flex flex-col gap-5 py-2 sm:px-8 sm:py-4">
            <PostBody html={post.body} />
            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-border pt-4">
                {post.tags.map((tag) => <Badge key={tag} variant="outline">{t(tag as Message)}</Badge>)}
              </div>
            )}
          </CardContent>
        </Card>
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("Details")}>
            <Facts>
              <Fact label={t("Status")}><PostStatusBadge status={post.status} /></Fact>
              <Fact label={t("Author")}>
                {author ? <span className="flex min-w-0 items-center gap-2"><PersonAvatar person={author} /><InlineLink to={`/profiles/user/${encodeURIComponent(author.id)}`}>{author.name}</InlineLink></span> : "—"}
              </Fact>
              {post.publishedAt && <Fact label={t("Published")}><bdi>{format.date(post.publishedAt)}</bdi></Fact>}
              {scheduledDate && <Fact label={t("Goes live")}><bdi>{scheduledDate}</bdi></Fact>}
              <Fact label={t("Created")}><bdi>{format.date(post.createdAt)}</bdi></Fact>
              <Fact label={t("Updated")}><bdi>{format.date(post.updatedAt)}</bdi></Fact>
            </Facts>
          </Section>
          <SearchPreview post={post} />
        </div>
      </div>

      {scheduling && <ScheduleDialog post={post} close={() => setScheduling(false)} />}
      <UnpublishDialog post={post} open={unpublishing} onOpenChange={setUnpublishing} />
      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{fill(t("Delete {title}?"), { title: post.title })}</AlertDialogTitle>
            <AlertDialogDescription>{post.status === "published" ? t("The post comes down for readers and is removed for good. It can’t be undone.") : t("The post is removed for good. It can’t be undone.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <AlertDialogClose variant="destructive" data-agent-confirm={`Deletes the post “${post.title}”`} onClick={() => {
              try {
                actions.deletePost(post.id)
                router.navigate(blogPath)
              } catch (error) {
                toaster.error(error instanceof Error ? error.message : t("Could not change this post."))
              }
            }}>
              {t("Delete post")}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** The post's body, read-only through the Rich Text Editor, so it renders exactly as it was written. */
function PostBody({ html }: { html: string }) {
  const t = useT()
  const { state } = useStore()
  return (
    <RichTextEditor
      readOnly dir={state.appearance.dir} label={t("Post body")} format="html" value={html} layout="document" headingLevels={POST_HEADINGS}
      locale={localeForLanguage(t.language)} labels={frontdeskEditorLabels(t.language)}
      className="border-0! [--rich-text-editor-surface:transparent] [--rich-text-editor-measure:68ch]"
    >
      <RichTextEditorViewport className="p-0! wrap-anywhere">
        {({ ready }) => !ready && <p>{plainText(html)}</p>}
      </RichTextEditorViewport>
    </RichTextEditor>
  )
}

/** The page h1 is the post title, so the body starts at h2. */
const POST_HEADINGS = [2, 3, 4] as const

/** How the post shows up in a search result, so the author can tune the title and excerpt. */
function SearchPreview({ post }: { post: Pick<Post, "title" | "slug" | "excerpt"> }) {
  const t = useT()
  const title = `${post.title || t("Untitled post")} · Larkspur`
  return (
    <Section title={t("Search preview")} description={t("How the post can appear in search results.")}>
      <div className="flex min-w-0 flex-col gap-1" dir="ltr">
        <p className="truncate text-[12px] text-muted-foreground">larkspur.example › blog › {post.slug || "…"}</p>
        <p className="line-clamp-2 text-[15px] leading-snug font-medium text-[color:var(--chart-1)]" dir="auto">{title}</p>
        <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground" dir="auto">{post.excerpt || t("The excerpt appears here.")}</p>
      </div>
      {title.length > 60 && <p className="mt-3 text-[12px] text-muted-foreground">{t("Titles over 60 characters may be cut short.")}</p>}
    </Section>
  )
}

/* ------------------------------------------------------------------ writing a post */

type PostDraft = Pick<Post, "title" | "slug" | "excerpt" | "body" | "tags">
type PostErrors = Partial<Record<keyof PostDraft | "save", string>>

export function PostEditorPage({ id }: { id?: string }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const announcement = useListAnnouncement()
  const language = useLanguage()
  const post = id ? state.posts.find((row) => row.id === id) : undefined
  const [draft, setDraft] = React.useState<PostDraft>(() => post
    ? { title: post.title, slug: post.slug, excerpt: post.excerpt, body: post.body, tags: post.tags }
    : { title: "", slug: "", excerpt: "", body: "", tags: [] })
  const [slugTouched, setSlugTouched] = React.useState(!!post)
  const [errors, setErrors] = React.useState<PostErrors>({})
  const [scheduling, setScheduling] = React.useState<Post | null>(null)
  const form = React.useRef<HTMLFormElement>(null)
  const [fallbackSlug] = React.useState(() => `post-${(id ?? crypto.randomUUID()).replace(/[^a-z0-9]/gi, "").slice(-8).toLowerCase()}`)
  const scheduleRequested = !!post && post.status === "draft" && router.query.get("schedule") === "1"
  React.useEffect(() => {
    if (!scheduleRequested || !post) return
    setScheduling(post)
    router.setQuery({ schedule: null }, { replace: true })
  }, [scheduleRequested, post, router])
  if (id && !post) return <ErrorPage code="404" />

  const topics = [...new Set<string>([...postTags, ...(post?.tags ?? [])])]
    .map((value) => ({ value, label: translate(language, value) }))

  const set = <K extends keyof PostDraft>(key: K, value: PostDraft[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value, ...(key === "title" && !slugTouched ? { slug: String(value).trim() ? slugify(String(value)) || fallbackSlug : "" } : {}) }))
    setErrors((previous) => ({ ...previous, [key]: undefined, ...(key === "title" ? { slug: undefined } : {}), save: undefined }))
  }

  function validate() {
    const next: PostErrors = {}
    if (!draft.title.trim()) next.title = t("Enter a title.")
    if ((draft.slug || draft.title.trim()) && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) next.slug = t("Use lowercase letters, numbers and single hyphens.")
    else if (state.posts.some((row) => row.slug === draft.slug && row.id !== post?.id)) next.slug = t("Another post already uses this address.")
    if (!draft.excerpt.trim()) next.excerpt = t("Write a one- or two-sentence excerpt.")
    else if (draft.excerpt.trim().length > 200) next.excerpt = t("Keep the excerpt under 200 characters.")
    if (plainText(draft.body).length < 20) next.body = t("Write the post before saving it.")
    setErrors(next)
    if (Object.keys(next).length) requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid] [contenteditable]")?.focus())
    return !Object.keys(next).length
  }

  /** Save keeps the status. Publish on a saved post is one write; a new post is created as a draft first, then published or scheduled. */
  function save(intent: "save" | "publish" | "schedule") {
    if (!validate()) return
    const content = { title: draft.title.trim(), excerpt: draft.excerpt.trim(), body: draft.body, tags: draft.tags, slug: draft.slug || fallbackSlug }
    try {
      if (post) {
        if (intent === "publish") {
          actions.publishPost(post.id, undefined, content)
          return router.navigate(postPath(post.id))
        }
        const saved = actions.updatePost(post.id, content)
        if (intent === "schedule") setScheduling(saved)
        else router.navigate(postPath(post.id))
      } else {
        const created = actions.createPost(content)
        if (intent === "publish") actions.publishPost(created.id)
        /* The edit page is a fresh mount, so the intent to schedule travels in the address and opens the dialog there. */
        if (intent === "schedule") router.navigate(`${postPath(created.id)}/edit?schedule=1`, { replace: true })
        else router.navigate(postPath(created.id))
      }
    } catch (error) {
      setErrors({ save: error instanceof Error ? error.message : t("Could not save this post.") })
    }
  }

  const live = post?.status === "published"

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: post ? postPath(post.id) : blogPath, label: post ? post.title : t("Blog") }}
        title={post ? t("Edit post") : t("Create post")}
        badges={post && <PostStatusBadge status={post.status} />}
        description={post ? post.title : t("Write an update or a guide for clinic teams.")}
      />
      <form ref={form} noValidate onSubmit={(event) => { event.preventDefault(); save("save") }} className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <Card className="min-w-0">
          <CardHeader><CardTitle render={<h2 />}>{t("Post")}</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <LabelledField label={t("Title")} name="title" error={errors.title}>
              <Input name="title" value={draft.title} onChange={(event) => set("title", event.target.value)} dir="auto" placeholder={t("e.g. Set holiday hours before the end of the year")} />
            </LabelledField>
            <LabelledField label={t("Address")} name="slug" error={errors.slug} hint={t("The last part of the post’s link.")}>
              <div className="flex min-w-0 items-center gap-2" dir="ltr">
                <span className="shrink-0 text-[13px] text-muted-foreground">/blog/</span>
                <Input name="slug" value={draft.slug} aria-invalid={!!errors.slug} onChange={(event) => { setSlugTouched(true); set("slug", slugify(event.target.value) + (event.target.value.endsWith("-") ? "-" : "")) }} dir="ltr" />
              </div>
            </LabelledField>
            <LabelledField label={t("Excerpt")} name="excerpt" error={errors.excerpt} hint={fill(t("{count} of 200 characters. Shown in lists and search results."), { count: count(draft.excerpt.trim().length, language) })}>
              <Textarea name="excerpt" rows={2} value={draft.excerpt} onChange={(event) => set("excerpt", event.target.value)} dir="auto" />
            </LabelledField>
            <div className="flex min-w-0 flex-col gap-1.5" data-invalid={errors.body ? "" : undefined}>
              <div id="post-body-label" className="text-[13px] font-medium">{t("Body")}</div>
              <RichTextEditor
                label={t("Body")}
                locale={localeForLanguage(language)}
                dir={state.appearance.dir}
                layout="document"
                format="html"
                headingLevels={POST_HEADINGS}
                defaultValue={draft.body}
                onValueChange={(value) => { if (typeof value === "string") set("body", value) }}
                counts="words"
                labels={frontdeskEditorLabels(language, { emptyDocument: t("Write the post…") })}
                invalid={!!errors.body}
                describedBy={errors.body ? "post-body-error" : undefined}
                className="[--rich-text-editor-body-size:0.9375rem] [--rich-text-editor-min-height:22rem] [--rich-text-editor-inset:1.25rem]"
              />
              {errors.body && <p id="post-body-error" role="alert" className="text-xs text-destructive">{errors.body}</p>}
            </div>
          </CardContent>
        </Card>
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)] lg:sticky lg:top-4">
          <Card>
            <CardHeader><CardTitle render={<h2 />}>{t("Publishing")}</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-4 text-[13px]">
              <p className="text-muted-foreground">
                {live ? t("This post is live. Saving updates it for readers right away.")
                  : post?.status === "scheduled" ? t("This post is scheduled. Saving keeps its schedule.")
                  : t("Drafts are visible to your team only.")}
              </p>
              <div className="flex flex-col gap-2">
                <span className="font-medium">{t("Topics")}</span>
                <Combobox<string, true> announcement={announcement} multiple value={draft.tags} onValueChange={(value) => set("tags", value ?? [])} items={topics} autoHighlight>
                  <ComboboxControl>
                    <ComboboxChips>
                      {draft.tags.map((tag) => {
                        const label = translate(language, tag)
                        return <ComboboxChip key={tag} value={tag}><bdi>{label}</bdi><ComboboxChipRemove aria-label={fill(t("Remove topic {name}"), { name: label })} /></ComboboxChip>
                      })}
                      <ComboboxInput aria-label={t("Topics")} placeholder={t("Add topics")} />
                    </ComboboxChips>
                    <ComboboxTrigger aria-label={t("Show topics")} />
                  </ComboboxControl>
                  <ComboboxContent align="start">
                    <ComboboxEmpty>{t("No results found.")}</ComboboxEmpty>
                    <ComboboxList>{(list) => <ComboboxItems items={list.items} />}</ComboboxList>
                  </ComboboxContent>
                </Combobox>
              </div>
              <p className="text-muted-foreground tabular-nums">{counted(t, readingMinutes(draft.body), "{count} min read", "{count} min read")}</p>
              {errors.save && <p role="alert" className="text-destructive">{errors.save}</p>}
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-2 border-t border-border pt-4">
              {live ? (
                <Button type="submit" variant="primary" data-agent-confirm={`Updates the published post “${draft.title.trim() || post?.title}” for readers`}>{t("Update post")}</Button>
              ) : <>
                <Button type="button" variant="primary" data-agent-confirm={`Publishes “${draft.title.trim() || "the post"}” now`} onClick={() => save("publish")}><Send {...icon} className="rtl:-scale-x-100" />{t("Publish now")}</Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="submit">{post?.status === "scheduled" ? t("Save") : t("Save draft")}</Button>
                  <Button type="button" onClick={() => save("schedule")}><CalendarClock {...icon} />{t("Schedule…")}</Button>
                </div>
              </>}
            </CardFooter>
          </Card>
          <SearchPreview post={draft} />
        </div>
      </form>
      {scheduling && <ScheduleDialog post={scheduling} close={() => { setScheduling(null); router.navigate(postPath(scheduling.id)) }} />}
    </div>
  )
}
