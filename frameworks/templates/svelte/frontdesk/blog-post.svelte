<script lang="ts">
  import { CalendarClock, Ellipsis, Pencil, Send, Trash2, Undo2 } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { RichTextEditor, RichTextEditorViewport } from "$lib/components/keyframery/rich-text-editor"

  import { blogPath, plainText, postHeadings, postPath, readingMinutes } from "./blog-kit"
  import PostStatusBadge from "./blog-post-status.svelte"
  import ScheduleDialog from "./blog-schedule.svelte"
  import SearchPreview from "./blog-search-preview.svelte"
  import UnpublishDialog from "./blog-unpublish.svelte"
  import type { Post } from "./data"
  import { ErrorPage } from "./errors"
  import { frontdeskEditorLabels } from "./editor-strings"
  import { date, localeForLanguage, time } from "./format"
  import { useLanguage, useT, type Message } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import RemovalDialog from "./settings-removal-dialog.svelte"
  import { can, toaster, useStore } from "./store.svelte"
  import { Fact, Facts, Section } from "./team-kit"
  import { counted, fill } from "./team-strings"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const localDate = (value: string) => date(value, language())
  const scheduledDate = (value: string) => `${localDate(value)}, ${time(value, language())} UTC`
  let scheduling = $state(false)
  let unpublishing = $state(false)
  let deleting = $state.raw<Post | null>(null)
  let deleted = $state(false)
  let post = $derived(store.state.posts.find((row) => row.id === id || row.slug === id) ?? deleting)
  let editable = $derived(can(store.state, "blog:write"))

  function remove(subject: Post) {
    try {
      store.actions.deletePost(subject.id)
      deleted = true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not change this post."))
    }
  }

  function closeRemoval() {
    if (deleted) {
      const navigation = router.navigate(blogPath)
      void Promise.resolve(navigation).then(() => { deleting = null })
    } else deleting = null
  }
</script>

{#if post}
  {@const subject = post}
  {@const author = store.state.team.find((member) => member.id === subject.authorId)}
  {@const when = subject.publishedAt
    ? fill(t("Published {date}"), { date: localDate(subject.publishedAt) })
    : subject.scheduledAt ? fill(t("Scheduled for {date}"), { date: scheduledDate(subject.scheduledAt) })
    : fill(t("Draft, edited {date}"), { date: localDate(subject.updatedAt) })}
  {#snippet actions()}
    <LinkButton link={linkProps(router, `${postPath(subject.id)}/edit`)}><Pencil {...icon} />{t("Edit")}</LinkButton>
    {#if subject.status === "draft"}
      <Button onclick={() => { scheduling = true }}><CalendarClock {...icon} />{t("Schedule…")}</Button>
    {/if}
    {#if subject.status === "published"}
      <Button onclick={() => { unpublishing = true }}><Undo2 {...icon} />{t("Unpublish")}</Button>
    {:else}
      <Button variant="primary" data-agent-confirm={`Publishes “${subject.title}” now`} onclick={() => store.actions.publishPost(subject.id)}><Send {...icon} class="rtl:-scale-x-100" />{t("Publish now")}</Button>
    {/if}
    <Menu>
      <MenuTrigger aria-label={t("More post actions")}>
        {#snippet render({ props })}
          <Button {...props} size="icon" variant="ghost"><Ellipsis {...icon} /></Button>
        {/snippet}
      </MenuTrigger>
      <MenuContent align="end">
        {#if subject.status === "scheduled"}
          <MenuItem value="unschedule" onclick={() => { unpublishing = true }}>{t("Cancel schedule")}</MenuItem>
          <MenuItem value="reschedule" onclick={() => { scheduling = true }}>{t("Change schedule…")}</MenuItem>
        {/if}
        <MenuItem value="delete" destructive onclick={() => { deleting = subject }}><Trash2 {...icon} />{t("Delete post")}</MenuItem>
      </MenuContent>
    </Menu>
  {/snippet}
  <div class={pageStack}>
    <PageHeader back={{ to: blogPath, label: t("Blog") }} title={subject.title} actions={editable ? actions : undefined}>
      {#snippet badges()}<PostStatusBadge status={subject.status} />{/snippet}
      {#snippet description()}{author?.name} · <bdi>{when}</bdi> · {counted(t, readingMinutes(subject.body), "{count} min read", "{count} min read")}{/snippet}
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <Card class="min-w-0">
        {#snippet render({ props, state, children })}<article {...props} aria-label={subject.title}>{@render children?.(state)}</article>{/snippet}
        <CardContent class="flex flex-col gap-5 py-2 sm:px-8 sm:py-4">
          <RichTextEditor readOnly dir={store.state.appearance.dir} label={t("Post body")} format="html" value={subject.body} layout="document" headingLevels={postHeadings}
            locale={localeForLanguage(language())} labels={frontdeskEditorLabels(language())}
            class="border-0! [--rich-text-editor-surface:transparent] [--rich-text-editor-measure:68ch]">
            <RichTextEditorViewport class="p-0! wrap-anywhere">
              {#snippet children({ ready })}{#if !ready}<p>{plainText(subject.body)}</p>{/if}{/snippet}
            </RichTextEditorViewport>
          </RichTextEditor>
          {#if subject.tags.length}
            <div class="flex flex-wrap gap-1.5 border-t border-border pt-4">
              {#each subject.tags as tag (tag)}<Badge variant="outline">{t(tag as Message)}</Badge>{/each}
            </div>
          {/if}
        </CardContent>
      </Card>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("Details")}>
          <Facts>
            <Fact label={t("Status")}><PostStatusBadge status={subject.status} /></Fact>
            <Fact label={t("Author")}>
              {#if author}
                <span class="flex min-w-0 items-center gap-2"><PersonAvatar person={author} /><InlineLink to={`/profiles/user/${encodeURIComponent(author.id)}`}>{author.name}</InlineLink></span>
              {:else}—{/if}
            </Fact>
            {#if subject.publishedAt}<Fact label={t("Published")}><bdi>{localDate(subject.publishedAt)}</bdi></Fact>{/if}
            {#if subject.scheduledAt}<Fact label={t("Goes live")}><bdi>{scheduledDate(subject.scheduledAt)}</bdi></Fact>{/if}
            <Fact label={t("Created")}><bdi>{localDate(subject.createdAt)}</bdi></Fact>
            <Fact label={t("Updated")}><bdi>{localDate(subject.updatedAt)}</bdi></Fact>
          </Facts>
        </Section>
        <SearchPreview post={subject} />
      </div>
    </div>
    {#if scheduling}<ScheduleDialog post={subject} close={() => { scheduling = false }} />{/if}
    {#if unpublishing}<UnpublishDialog post={subject} close={() => { unpublishing = false }} />{/if}
    <RemovalDialog waitForExit onClose={closeRemoval} removal={deleting ? {
      title: fill(t("Delete {title}?"), { title: subject.title }),
      description: subject.status === "published" ? t("The post comes down for readers and is removed for good. It can’t be undone.") : t("The post is removed for good. It can’t be undone."),
      confirm: `Deletes the post “${subject.title}”`,
      label: t("Delete post"),
      run: () => remove(subject),
    } : null} />
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
