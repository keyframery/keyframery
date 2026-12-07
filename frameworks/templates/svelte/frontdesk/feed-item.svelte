<script lang="ts">
  import { ArrowUpRight, Ellipsis, MessageSquare, Pencil, SmilePlus, Trash2 } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import { feedReactions, type FeedEntry } from "./data"
  import EditDialog from "./feed-edit.svelte"
  import { canManage, entryPath, kindName, relatedLabel, userPath } from "./feed-kit"
  import { ago, count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, me, toaster, useStore } from "./store.svelte"
  import { counted, fill } from "./team-strings"

  let { entry, expanded = false, onRemove }: { entry: FeedEntry; expanded?: boolean; onRemove: (entry: FeedEntry) => void } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let author = $derived(store.state.team.find((member) => member.id === entry.authorId))
  let actor = $derived(me(store.state))
  let writable = $derived(can(store.state, "feed:write"))
  let manageable = $derived(canManage(store.state, entry))
  let editing = $state(false)
  let commenting = $state(false)
  let commentBody = $state("")
  let comments = $derived(expanded ? entry.comments : entry.comments.slice(-2))
  let hidden = $derived(entry.comments.length - comments.length)

  function react(emoji: string) {
    try {
      store.actions.reactToFeed(entry.id, emoji)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not react to this post."))
    }
  }

  function comment(event: SubmitEvent) {
    event.preventDefault()
    if (!commentBody.trim()) return
    try {
      store.actions.commentOnFeed(entry.id, commentBody.trim())
      commentBody = ""
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not add this comment."))
    }
  }
</script>

<Card>
  {#snippet render({ props, state, children })}
    <article {...props} aria-label={expanded ? entry.title : undefined} aria-labelledby={expanded ? undefined : `feed-${entry.id}-title`}>
      {@render children?.(state)}
    </article>
  {/snippet}
  <CardContent class="flex flex-col gap-3">
    <header class="flex min-w-0 items-start gap-3">
      <PersonAvatar person={author} size="md" />
      <div class="flex min-w-0 flex-1 flex-col">
        <p class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
          {#if author}<InlineLink to={userPath(author.id)}>{author.name}</InlineLink>
          {:else}<span class="font-semibold">{t("Former teammate")}</span>{/if}
          <span class="text-muted-foreground">{author?.title}</span>
        </p>
        <p class="flex items-center gap-2 text-[12px] text-muted-foreground">
          <time datetime={entry.at}>{ago(entry.at, language())}</time>
          <Badge variant="outline" class="h-5 px-1.5 text-[11px]">{t(kindName[entry.kind])}</Badge>
        </p>
      </div>
      {#if manageable}
        <Menu>
          <MenuTrigger aria-label={t("Post actions")}>
            {#snippet render({ props })}<Button {...props} size="icon-sm" variant="ghost"><Ellipsis {...icon} /></Button>{/snippet}
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem value="edit" onclick={() => { editing = true }}><Pencil {...icon} />{t("Edit post")}</MenuItem>
            <MenuItem value="delete" destructive onclick={() => onRemove(entry)}><Trash2 {...icon} />{t("Delete post")}</MenuItem>
          </MenuContent>
        </Menu>
      {/if}
    </header>
    <div class="flex min-w-0 flex-col gap-1">
      {#if !expanded}
        <h3 id={`feed-${entry.id}-title`} class="text-[15px] leading-snug font-semibold text-pretty" dir="auto">
          <a {...linkProps(router, entryPath(entry.id))} class="hover:underline underline-offset-4 decoration-foreground/30">{entry.title}</a>
        </h3>
      {/if}
      <p class="max-w-[68ch] text-[14px] leading-relaxed whitespace-pre-line text-pretty" dir="auto">{entry.body}</p>
      {#if entry.to && router.canOpen(entry.to) && router.isReady(entry.to)}
        <a {...linkProps(router, entry.to)} class="mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
          {t(relatedLabel(entry.to))}<ArrowUpRight {...icon} class="size-3.5 rtl:-scale-x-100" />
        </a>
      {/if}
    </div>
    <div class="flex flex-wrap items-center gap-1.5">
      {#each entry.reactions as reaction (reaction.emoji)}
        {@const mine = !!actor && reaction.memberIds.includes(actor.id)}
        {@const names = reaction.memberIds.map((id) => store.state.team.find((member) => member.id === id)?.name).filter(Boolean).join(", ")}
        <Button size="sm" variant="ghost" disabled={!writable} aria-pressed={mine} title={names}
          aria-label={fill(t("{emoji} reactions: {count}"), { emoji: reaction.emoji, count: count(reaction.memberIds.length, language()) })}
          onclick={() => react(reaction.emoji)}
          class={cn("h-7 gap-1 rounded-full px-2.5 tabular-nums shadow-[0_0_0_1px_var(--border)]", mine && "bg-[color-mix(in_oklab,var(--chart-1)_14%,transparent)] shadow-[0_0_0_1px_color-mix(in_oklab,var(--chart-1)_45%,transparent)]")}>
          <span aria-hidden="true">{reaction.emoji}</span>{count(reaction.memberIds.length, language())}
        </Button>
      {/each}
      {#if writable}
        <Menu>
          <MenuTrigger aria-label={t("Add a reaction")}>
            {#snippet render({ props })}<Button {...props} size="icon-sm" variant="ghost" class="size-7 rounded-full"><SmilePlus {...icon} /></Button>{/snippet}
          </MenuTrigger>
          <MenuContent align="start" class="min-w-0">
            <div class="flex gap-0.5 p-0.5">
              {#each feedReactions as emoji (emoji)}
                <MenuItem value={emoji} aria-label={fill(t("React with {emoji}"), { emoji })} class="justify-center px-2 text-[16px]" onclick={() => react(emoji)}>{emoji}</MenuItem>
              {/each}
            </div>
          </MenuContent>
        </Menu>
      {/if}
      {#if !expanded}
        <span class="ms-auto flex items-center gap-3">
          {#if entry.comments.length > 0}
            <a {...linkProps(router, entryPath(entry.id))} class="text-[13px] text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
              {counted(t, entry.comments.length, "{count} comment", "{count} comments")}
            </a>
          {/if}
          {#if writable}
            <Button size="sm" variant="ghost" aria-expanded={commenting} onclick={() => { commenting = !commenting }}>
              <MessageSquare {...icon} class="size-3.5" />{t("Comment")}
            </Button>
          {/if}
        </span>
      {/if}
    </div>
    {#if comments.length > 0 || (writable && (expanded || commenting))}
      <section aria-label={t("Comments")} class="flex flex-col gap-3 border-t border-border pt-3">
        {#if hidden > 0}<InlineLink to={entryPath(entry.id)} class="self-start text-[13px] font-medium">{counted(t, hidden, "Show {count} earlier comment", "Show {count} earlier comments")}</InlineLink>{/if}
        {#if comments.length}
          <ol class="flex flex-col gap-3">
            {#each comments as item (item.id)}
              {@const who = store.state.team.find((member) => member.id === item.authorId)}
              <li class="flex min-w-0 items-start gap-2.5">
                <PersonAvatar person={who} />
                <div class="min-w-0 flex-1 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px]">
                  <p class="flex flex-wrap items-baseline gap-x-2">
                    {#if who}<InlineLink to={userPath(who.id)}>{who.name}</InlineLink>
                    {:else}<span class="font-semibold">{t("Former teammate")}</span>{/if}
                    <time datetime={item.at} class="text-[12px] text-muted-foreground">{ago(item.at, language())}</time>
                  </p>
                  <p class="mt-0.5 whitespace-pre-line text-pretty" dir="auto">{item.body}</p>
                </div>
              </li>
            {/each}
          </ol>
        {/if}
        {#if writable && (expanded || commenting)}
          <form class="flex items-center gap-2.5" onsubmit={comment}>
            <PersonAvatar person={actor ?? undefined} />
            <Input autofocus={commenting} aria-label={fill(t("Comment on {title}"), { title: entry.title })} placeholder={t("Write a comment…")}
              value={commentBody} dir="auto" oninput={(event) => { commentBody = event.currentTarget.value }} class="flex-1" />
            <Button type="submit" size="sm" disabled={!commentBody.trim()}>{t("Comment")}</Button>
          </form>
        {/if}
      </section>
    {/if}
  </CardContent>
  {#if editing}<EditDialog {entry} close={() => { editing = false }} />{/if}
</Card>
