<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"

  import { dashboardFormat } from "./dashboard-widgets"
  import { DAY, feedKinds, type FeedEntry, type Member } from "./data"
  import { ErrorPage } from "./errors"
  import Composer from "./feed-composer.svelte"
  import FeedItem from "./feed-item.svelte"
  import { feedPath, kindName, userPath } from "./feed-kit"
  import { useLanguage, useT } from "./i18n"
  import { InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { useRouter } from "./router.svelte"
  import RemovalDialog from "./settings-removal-dialog.svelte"
  import { can, me, toaster, useStore } from "./store.svelte"
  import { Fact, Facts, Quiet, Section } from "./team-kit"
  import { fill } from "./team-strings"

  let { id }: { id?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let removing = $state.raw<FeedEntry | null>(null)
  let removed = $state(false)
  let kind = $derived(feedKinds.find((value) => value === router.query.get("kind")))
  let entry = $derived(id ? store.state.feed.find((row) => row.id === id) ?? removing : undefined)
  let entries = $derived.by(() => {
    const feed = removed && removing ? [...store.state.feed, removing] : store.state.feed
    return feed.filter((row) => !kind || row.kind === kind).sort((a, b) => b.at.localeCompare(a.at))
  })
  let week = $derived.by(() => {
    const latest = store.state.feed.reduce((at, row) => row.at > at ? row.at : at, "")
    return store.state.feed.filter((row) => Date.parse(row.at) > Date.parse(latest) - 7 * DAY)
  })
  let totals = $derived([
    ["Post", "Posts", week.length],
    ["comment", "Comments", week.reduce((n, row) => n + row.comments.length, 0)],
    ["reaction", "Reactions", week.reduce((n, row) => n + row.reactions.reduce((m, reaction) => m + reaction.memberIds.length, 0), 0)],
  ] as const)
  let active = $derived.by(() => {
    const posters = new Map<string, number>()
    for (const row of store.state.feed) {
      posters.set(row.authorId, (posters.get(row.authorId) ?? 0) + 1)
      for (const comment of row.comments) posters.set(comment.authorId, (posters.get(comment.authorId) ?? 0) + 1)
    }
    return [...posters].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, n]) => ({ member: store.state.team.find((row) => row.id === id), n }))
      .filter((row): row is { member: Member; n: number } => !!row.member)
  })
  let format = $derived(dashboardFormat(language()))
  const number = (n: number) => format.number(n)
  const onRemove = (row: FeedEntry) => { removing = row }
  let removingAuthor = $derived(store.state.team.find((row) => row.id === removing?.authorId))

  function remove(subject: FeedEntry) {
    try {
      store.actions.deleteFeedEntry(subject.id)
      removed = true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not delete this post."))
    }
  }

  function clearRemoval() {
    removed = false
    removing = null
  }

  function closeRemoval() {
    if (removed && id) void Promise.resolve(router.navigate(feedPath)).then(clearRemoval)
    else clearRemoval()
  }
</script>

{#if id}
  {#if entry}
    {@const author = store.state.team.find((member) => member.id === entry.authorId)}
    {@const participants = new Set([...entry.reactions.flatMap((reaction) => reaction.memberIds), ...entry.comments.map((comment) => comment.authorId)])}
    <div class={pageStack}>
      <PageHeader back={{ to: feedPath, label: t("Feed") }} title={entry.title} description={fill(t("Posted by {name}"), { name: author?.name ?? t("Former teammate") })}>
        {#snippet badges()}<Badge variant="outline">{t(kindName[entry.kind])}</Badge>{/snippet}
      </PageHeader>
      <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
        <FeedItem {entry} expanded {onRemove} />
        <Section title={t("Details")}>
          <Facts>
            <Fact label={t("Author")}>{#if author}<InlineLink to={userPath(author.id)}>{author.name}</InlineLink>{:else}—{/if}</Fact>
            <Fact label={t("Kind of post")}>{t(kindName[entry.kind])}</Fact>
            <Fact label={t("Posted")}><bdi>{format.date(entry.at)}, {format.time(entry.at)}</bdi></Fact>
            <Fact label={t("Comments")}>{number(entry.comments.length)}</Fact>
            <Fact label={t("People involved")}>{number(participants.size)}</Fact>
          </Facts>
        </Section>
      </div>
    </div>
  {:else}
    <ErrorPage code="404" />
  {/if}
{:else}
  <div class={pageStack}>
    <PageHeader title={t("Feed")} description={t("What the team is shipping, closing and celebrating.")} />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        {#if can(store.state, "feed:write")}<Composer />{/if}
        <SegmentedControl aria-label={t("Show")} value={kind ?? "all"} class="max-w-full self-start overflow-x-auto"
          onValueChange={(next) => { if (next) router.setQuery({ kind: next === "all" ? null : next }, { replace: false }) }}>
          <SegmentedControlItem value="all">{t("All")}</SegmentedControlItem>
          {#each feedKinds as value (value)}<SegmentedControlItem {value}>{t(kindName[value])}</SegmentedControlItem>{/each}
        </SegmentedControl>
        <h2 class="sr-only">{t("Posts")}</h2>
        {#if entries.length}
          <ol class="flex flex-col gap-[var(--fd-gap)]">
            {#each entries as row (row.id)}<li><FeedItem entry={row} {onRemove} /></li>{/each}
          </ol>
        {:else}
          <Card><CardContent class="py-10 text-center"><Quiet>{t("Nothing here yet. Share the first update.")}</Quiet></CardContent></Card>
        {/if}
      </div>
      <aside class="flex min-w-0 flex-col gap-[var(--fd-gap)] lg:sticky lg:top-4" aria-label={t("Feed summary")}>
        <Section title={t("This week")}>
          <dl class="grid grid-cols-3 gap-3 text-center">
            {#each totals as [one, many, n] (many)}
              <div class="flex flex-col-reverse gap-1">
                <dt class="text-[12px] text-muted-foreground first-letter:uppercase">{t(n === 1 ? one : many)}</dt>
                <dd class="text-[20px] leading-none font-semibold tabular-nums">{number(n)}</dd>
              </div>
            {/each}
          </dl>
        </Section>
        <Section title={t("Most active")}>
          <ul class="flex flex-col gap-2.5">
            {#each active as { member, n } (member.id)}
              <li class="flex min-w-0 items-center gap-2.5 text-[13px]">
                <PersonAvatar person={member} />
                <InlineLink to={userPath(member.id)} class="min-w-0 flex-1 truncate text-start">{member.name}</InlineLink>
                <span class="text-muted-foreground tabular-nums">{number(n)}</span>
              </li>
            {/each}
          </ul>
        </Section>
      </aside>
    </div>
  </div>
{/if}
<RemovalDialog waitForExit onClose={closeRemoval} removal={removing ? {
  title: t("Delete this post?"),
  description: removing.authorId === me(store.state)?.id ? t("The post and its comments are removed for everyone.")
    : fill(t("You’re deleting a post by {name}. It and its comments are removed for everyone."), { name: removingAuthor?.name ?? t("Former teammate") }),
  confirm: `Deletes the feed post “${removing.title}” and its comments`,
  label: t("Delete post"),
  run: () => { if (removing) remove(removing) },
} : null} />
