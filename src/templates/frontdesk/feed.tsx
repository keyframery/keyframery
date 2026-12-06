"use client"

import { ArrowUpRight, Ellipsis, MessageSquare, Pencil, SmilePlus, Trash2 } from "lucide-react"
import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { feedKinds, feedReactions, type FeedEntry, type Member } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import { ErrorPage } from "./errors"
import { ago } from "./format"
import type { Message } from "./i18n"
import { useLanguage, useT } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, effectiveRole, me, toaster, useStore, type State } from "./store"
import { Fact, Facts, Quiet, Section } from "./team-kit"
import { counted, fill } from "./team-strings"

export const feedPath = "/team/feed"
const entryPath = (id: string) => `${feedPath}/${encodeURIComponent(id)}`
const userPath = (id: string) => `/profiles/user/${encodeURIComponent(id)}`

export const feedRoutes: RouteDef[] = [
  { pattern: feedPath, title: "Feed", permission: "team:read", render: () => <FeedPage /> },
  {
    pattern: `${feedPath}/:id`, title: "Feed entry", permission: "team:read",
    crumbs: () => [{ label: "Feed", to: feedPath }, { label: "Feed entry" }],
    render: ({ params }) => <FeedEntryPage key={params.id} id={params.id} />,
  },
]

type Kind = FeedEntry["kind"]
const kinds = feedKinds
const kindName: Record<Kind, Message> = { update: "Update", project: "Project", deal: "Deal", release: "Release", member: "Team news" }
const reactionChoices = feedReactions

/** The same rule the store enforces: authors manage their own posts; owners and admins (not viewing as someone else) manage any. */
function canManage(state: State, entry: FeedEntry) {
  const actor = me(state)
  if (!actor || !can(state, "feed:write")) return false
  if (entry.authorId === actor.id) return true
  const role = effectiveRole(state)?.id
  return (actor.role === "owner" || actor.role === "admin") && (role === "owner" || role === "admin")
}

/* ------------------------------------------------------------------ the feed */

function FeedPage() {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const requested = router.query.get("kind")
  const kind = kinds.find((value) => value === requested)
  const entries = [...state.feed].filter((entry) => !kind || entry.kind === kind).sort((a, b) => b.at.localeCompare(a.at))

  const week = state.feed.filter((entry) => Date.parse(entry.at) > Date.parse(state.feed.reduce((latest, row) => row.at > latest ? row.at : latest, "")) - 7 * 86_400_000)
  const posters = new Map<string, number>()
  for (const entry of state.feed) {
    posters.set(entry.authorId, (posters.get(entry.authorId) ?? 0) + 1)
    for (const comment of entry.comments) posters.set(comment.authorId, (posters.get(comment.authorId) ?? 0) + 1)
  }
  const active = [...posters].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, n]) => ({ member: state.team.find((row) => row.id === id), n })).filter((row): row is { member: Member; n: number } => !!row.member)

  return (
    <div className={pageStack}>
      <PageHeader title={t("Feed")} description={t("What the team is shipping, closing and celebrating.")} />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          {can(state, "feed:write") && <Composer />}
          <SegmentedControl
            aria-label={t("Show")} value={kind ?? "all"} className="max-w-full self-start overflow-x-auto"
            onValueChange={(next) => { if (next) router.setQuery({ kind: next === "all" ? null : next }, { replace: false }) }}
          >
            <SegmentedControlItem value="all">{t("All")}</SegmentedControlItem>
            {kinds.map((value) => <SegmentedControlItem key={value} value={value}>{t(kindName[value])}</SegmentedControlItem>)}
          </SegmentedControl>
          <h2 className="sr-only">{t("Posts")}</h2>
          {entries.length ? (
            <ol className="flex flex-col gap-[var(--fd-gap)]">
              {entries.map((entry) => <li key={entry.id}><FeedItem entry={entry} /></li>)}
            </ol>
          ) : (
            <Card><CardContent className="py-10 text-center"><Quiet>{t("Nothing here yet. Share the first update.")}</Quiet></CardContent></Card>
          )}
        </div>
        <aside className="flex min-w-0 flex-col gap-[var(--fd-gap)] lg:sticky lg:top-4" aria-label={t("Feed summary")}>
          <Section title={t("This week")}>
            <dl className="grid grid-cols-3 gap-3 text-center">
              {([
                ["Post", "Posts", week.length],
                ["comment", "Comments", week.reduce((n, entry) => n + entry.comments.length, 0)],
                ["reaction", "Reactions", week.reduce((n, entry) => n + entry.reactions.reduce((m, reaction) => m + reaction.memberIds.length, 0), 0)],
              ] as const).map(([one, many, n]) => (
                <div key={many} className="flex flex-col-reverse gap-1">
                  <dt className="text-[12px] text-muted-foreground first-letter:uppercase">{t(n === 1 ? one : many)}</dt>
                  <dd className="text-[20px] leading-none font-semibold tabular-nums">{format.number(n)}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title={t("Most active")}>
            <ul className="flex flex-col gap-2.5">
              {active.map(({ member, n }) => (
                <li key={member.id} className="flex min-w-0 items-center gap-2.5 text-[13px]">
                  <PersonAvatar person={member} />
                  <InlineLink to={userPath(member.id)} className="min-w-0 flex-1 truncate text-start">{member.name}</InlineLink>
                  <span className="text-muted-foreground tabular-nums">{format.number(n)}</span>
                </li>
              ))}
            </ul>
          </Section>
        </aside>
      </div>
    </div>
  )
}

/** Write a post: a headline, a few lines and what it is about. One store write. */
function Composer() {
  const { state, actions } = useStore()
  const t = useT()
  const author = me(state)
  const [open, setOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [body, setBody] = React.useState("")
  const [kind, setKind] = React.useState<Kind>("update")
  const [errors, setErrors] = React.useState<{ title?: string; body?: string }>({})
  const form = React.useRef<HTMLFormElement>(null)

  const reset = () => { setTitle(""); setBody(""); setKind("update"); setErrors({}); setOpen(false) }
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const next = { title: title.trim() ? undefined : t("Add a headline."), body: body.trim() ? undefined : t("Say a little more.") }
    setErrors(next)
    if (next.title || next.body) return requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
    try {
      actions.createFeedEntry({ title: title.trim(), body: body.trim(), kind, to: undefined })
      reset()
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not post this update."))
    }
  }

  return (
    <Card>
      <CardContent>
        <form ref={form} noValidate onSubmit={submit} className="flex items-start gap-3" aria-label={t("Share an update")}>
          <PersonAvatar person={author ?? undefined} size="md" />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <LabelledField label={<span className="sr-only">{t("Headline")}</span>} error={errors.title} className="gap-0">
              <Input
                name="title" value={title} placeholder={t("Share an update with the team")} dir="auto"
                onFocus={() => setOpen(true)}
                onChange={(event) => { setTitle(event.target.value); setErrors((previous) => ({ ...previous, title: undefined })) }}
              />
            </LabelledField>
            {open && <>
              <LabelledField label={<span className="sr-only">{t("Details")}</span>} error={errors.body} className="gap-0">
                <Textarea name="body" rows={3} value={body} placeholder={t("What happened, and what comes next?")} dir="auto" onChange={(event) => { setBody(event.target.value); setErrors((previous) => ({ ...previous, body: undefined })) }} />
              </LabelledField>
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-40"><Choice label={t("Kind of post")} value={kind} onChange={(value) => setKind(value as Kind)} options={kinds.map((value) => ({ value, label: t(kindName[value]) }))} /></div>
                <div className="ms-auto flex gap-2">
                  <Button type="button" variant="ghost" onClick={reset}>{t("Cancel")}</Button>
                  <Button type="submit" variant="primary">{t("Post")}</Button>
                </div>
              </div>
            </>}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ one post */

function FeedItem({ entry, expanded = false }: { entry: FeedEntry; expanded?: boolean }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const { number } = useDashboardFormat()
  const language = useLanguage()
  const author = state.team.find((member) => member.id === entry.authorId)
  const actor = me(state)
  const writable = can(state, "feed:write")
  const manageable = canManage(state, entry)
  const [editing, setEditing] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [commenting, setCommenting] = React.useState(false)
  const comments = expanded ? entry.comments : entry.comments.slice(-2)
  const hidden = entry.comments.length - comments.length

  const react = (emoji: string) => {
    try {
      actions.reactToFeed(entry.id, emoji)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not react to this post."))
    }
  }

  return (
    <Card render={expanded ? <article aria-label={entry.title} /> : <article aria-labelledby={`feed-${entry.id}-title`} />}>
      <CardContent className="flex flex-col gap-3">
        <header className="flex min-w-0 items-start gap-3">
          <PersonAvatar person={author} size="md" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
              {author ? <InlineLink to={userPath(author.id)}>{author.name}</InlineLink> : <span className="font-semibold">{t("Former teammate")}</span>}
              <span className="text-muted-foreground">{author?.title}</span>
            </p>
            <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
              <time dateTime={entry.at}>{ago(entry.at, language)}</time>
              <Badge variant="outline" className="h-5 px-1.5 text-[11px]">{t(kindName[entry.kind])}</Badge>
            </p>
          </div>
          {manageable && (
            <Menu>
              <MenuTrigger aria-label={t("Post actions")} render={<Button size="icon-sm" variant="ghost" />}><Ellipsis {...icon} /></MenuTrigger>
              <MenuContent align="end">
                <MenuItem value="edit" onClick={() => setEditing(true)}><Pencil {...icon} />{t("Edit post")}</MenuItem>
                <MenuItem value="delete" destructive onClick={() => setDeleting(true)}><Trash2 {...icon} />{t("Delete post")}</MenuItem>
              </MenuContent>
            </Menu>
          )}
        </header>

        <div className="flex min-w-0 flex-col gap-1">
          {!expanded && (
            <h3 id={`feed-${entry.id}-title`} className="text-[15px] leading-snug font-semibold text-pretty" dir="auto">
              <a {...linkProps(router, entryPath(entry.id))} className="hover:underline underline-offset-4 decoration-foreground/30">{entry.title}</a>
            </h3>
          )}
          <p className="max-w-[68ch] text-[14px] leading-relaxed whitespace-pre-line text-pretty" dir="auto">{entry.body}</p>
          {entry.to && router.canOpen(entry.to) && (
            <a {...linkProps(router, entry.to)} className="mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
              {t(relatedLabel(entry.to))}<ArrowUpRight {...icon} className="size-3.5 rtl:-scale-x-100" />
            </a>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {entry.reactions.map((reaction) => {
            const mine = !!actor && reaction.memberIds.includes(actor.id)
            const names = reaction.memberIds.map((id) => state.team.find((member) => member.id === id)?.name).filter(Boolean).join(", ")
            return (
              <Button
                key={reaction.emoji} size="sm" variant="ghost" disabled={!writable} aria-pressed={mine}
                title={names} aria-label={fill(t("{emoji} reactions: {count}"), { emoji: reaction.emoji, count: number(reaction.memberIds.length) })}
                onClick={() => react(reaction.emoji)}
                className={cn("h-7 gap-1 rounded-full px-2.5 tabular-nums shadow-[0_0_0_1px_var(--border)]", mine && "bg-[color-mix(in_oklab,var(--chart-1)_14%,transparent)] shadow-[0_0_0_1px_color-mix(in_oklab,var(--chart-1)_45%,transparent)]")}
              >
                <span aria-hidden>{reaction.emoji}</span>{number(reaction.memberIds.length)}
              </Button>
            )
          })}
          {writable && (
            <Menu>
              <MenuTrigger aria-label={t("Add a reaction")} render={<Button size="icon-sm" variant="ghost" className="size-7 rounded-full" />}><SmilePlus {...icon} /></MenuTrigger>
              <MenuContent align="start" className="min-w-0">
                <div className="flex gap-0.5 p-0.5">
                  {reactionChoices.map((emoji) => <MenuItem key={emoji} value={emoji} aria-label={fill(t("React with {emoji}"), { emoji })} className="justify-center px-2 text-[16px]" onClick={() => react(emoji)}>{emoji}</MenuItem>)}
                </div>
              </MenuContent>
            </Menu>
          )}
          {!expanded && (
            <span className="ms-auto flex items-center gap-3">
              {entry.comments.length > 0 && (
                <a {...linkProps(router, entryPath(entry.id))} className="text-[13px] text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
                  {counted(t, entry.comments.length, "{count} comment", "{count} comments")}
                </a>
              )}
              {writable && (
                <Button size="sm" variant="ghost" aria-expanded={commenting} onClick={() => setCommenting((open) => !open)}>
                  <MessageSquare {...icon} className="size-3.5" />{t("Comment")}
                </Button>
              )}
            </span>
          )}
        </div>

        {(comments.length > 0 || (writable && (expanded || commenting))) && (
          <section aria-label={t("Comments")} className="flex flex-col gap-3 border-t border-border pt-3">
            {hidden > 0 && <InlineLink to={entryPath(entry.id)} className="self-start text-[13px] font-medium">{counted(t, hidden, "Show {count} earlier comment", "Show {count} earlier comments")}</InlineLink>}
            {comments.length > 0 && (
              <ol className="flex flex-col gap-3">
                {comments.map((comment) => {
                  const who = state.team.find((member) => member.id === comment.authorId)
                  return (
                    <li key={comment.id} className="flex min-w-0 items-start gap-2.5">
                      <PersonAvatar person={who} />
                      <div className="min-w-0 flex-1 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px]">
                        <p className="flex flex-wrap items-baseline gap-x-2">
                          {who ? <InlineLink to={userPath(who.id)}>{who.name}</InlineLink> : <span className="font-semibold">{t("Former teammate")}</span>}
                          <time dateTime={comment.at} className="text-[12px] text-muted-foreground">{ago(comment.at, language)}</time>
                        </p>
                        <p className="mt-0.5 whitespace-pre-line text-pretty" dir="auto">{comment.body}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
            {writable && (expanded || commenting) && <CommentForm entry={entry} autoFocus={commenting} />}
          </section>
        )}
      </CardContent>
      {editing && <EditDialog entry={entry} close={() => setEditing(false)} />}
      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete this post?")}</AlertDialogTitle>
            <AlertDialogDescription>{entry.authorId === actor?.id ? t("The post and its comments are removed for everyone.") : fill(t("You’re deleting a post by {name}. It and its comments are removed for everyone."), { name: author?.name ?? t("Former teammate") })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <AlertDialogClose variant="destructive" data-agent-confirm={`Deletes the feed post “${entry.title}” and its comments`} onClick={() => {
              try {
                actions.deleteFeedEntry(entry.id)
                if (expanded) router.navigate(feedPath)
              } catch (error) {
                toaster.error(error instanceof Error ? error.message : t("Could not delete this post."))
              }
            }}>
              {t("Delete post")}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

function relatedLabel(to: string): Message {
  if (to.startsWith("/projects")) return "Open project"
  if (to.startsWith("/crm/deals")) return "Open deal"
  if (to.startsWith("/team/blog")) return "Read the post"
  if (to.startsWith("/team/users") || to.startsWith("/profiles/user")) return "View profile"
  return "Open"
}

function CommentForm({ entry, autoFocus }: { entry: FeedEntry; autoFocus?: boolean }) {
  const { state, actions } = useStore()
  const t = useT()
  const [body, setBody] = React.useState("")
  const author = me(state)
  return (
    <form
      className="flex items-center gap-2.5"
      onSubmit={(event) => {
        event.preventDefault()
        if (!body.trim()) return
        try {
          actions.commentOnFeed(entry.id, body.trim())
          setBody("")
        } catch (error) {
          toaster.error(error instanceof Error ? error.message : t("Could not add this comment."))
        }
      }}
    >
      <PersonAvatar person={author ?? undefined} />
      <Input autoFocus={autoFocus} aria-label={fill(t("Comment on {title}"), { title: entry.title })} placeholder={t("Write a comment…")} value={body} dir="auto" onChange={(event) => setBody(event.target.value)} className="flex-1" />
      <Button type="submit" size="sm" disabled={!body.trim()}>{t("Comment")}</Button>
    </form>
  )
}

function EditDialog({ entry, close }: { entry: FeedEntry; close: () => void }) {
  const { actions } = useStore()
  const t = useT()
  const [title, setTitle] = React.useState(entry.title)
  const [body, setBody] = React.useState(entry.body)
  const [kind, setKind] = React.useState<Kind>(entry.kind)
  const [error, setError] = React.useState<{ title?: string; body?: string; save?: string }>({})
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:520px]">
        <form
          noValidate className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            const next = { title: title.trim() ? undefined : t("Add a headline."), body: body.trim() ? undefined : t("Say a little more.") }
            if (next.title || next.body) return setError(next)
            try {
              actions.updateFeedEntry(entry.id, { title: title.trim(), body: body.trim(), kind })
              close()
            } catch (problem) {
              setError({ save: problem instanceof Error ? problem.message : t("Could not save this post.") })
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("Edit post")}</DialogTitle>
            <DialogDescription>{t("Changes show for everyone who follows the feed.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Headline")} error={error.title}><Input value={title} dir="auto" onChange={(event) => setTitle(event.target.value)} /></LabelledField>
          <LabelledField label={t("Details")} error={error.body}><Textarea rows={4} value={body} dir="auto" onChange={(event) => setBody(event.target.value)} /></LabelledField>
          <LabelledField label={t("Kind of post")}>
            <Choice label={t("Kind of post")} value={kind} onChange={(value) => setKind(value as Kind)} options={kinds.map((value) => ({ value, label: t(kindName[value]) }))} />
          </LabelledField>
          {error.save && <p role="alert" className="text-[13px] text-destructive">{error.save}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary">{t("Save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ one post, on its own page */

function FeedEntryPage({ id }: { id: string }) {
  const { state } = useStore()
  const t = useT()
  const format = useDashboardFormat()
  const entry = state.feed.find((row) => row.id === id)
  if (!entry) return <ErrorPage code="404" />
  const author = state.team.find((member) => member.id === entry.authorId)
  const people = new Set([...entry.reactions.flatMap((reaction) => reaction.memberIds), ...entry.comments.map((comment) => comment.authorId)])

  return (
    <div className={pageStack}>
      <PageHeader back={{ to: feedPath, label: t("Feed") }} title={entry.title} badges={<Badge variant="outline">{t(kindName[entry.kind])}</Badge>} description={fill(t("Posted by {name}"), { name: author?.name ?? t("Former teammate") })} />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
        <FeedItem entry={entry} expanded />
        <Section title={t("Details")}>
          <Facts>
            <Fact label={t("Author")}>{author ? <InlineLink to={userPath(author.id)}>{author.name}</InlineLink> : "—"}</Fact>
            <Fact label={t("Kind of post")}>{t(kindName[entry.kind])}</Fact>
            <Fact label={t("Posted")}><bdi>{format.date(entry.at)}, {format.time(entry.at)}</bdi></Fact>
            <Fact label={t("Comments")}>{format.number(entry.comments.length)}</Fact>
            <Fact label={t("People involved")}>{format.number(people.size)}</Fact>
          </Facts>
        </Section>
      </div>
    </div>
  )
}
