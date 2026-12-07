<script module lang="ts">
  import type { Language } from "./data"
  import { count } from "./format"
  import type { Message } from "./i18n"

  export function replyCount(t: (key: Message) => string, language: Language, total: number) {
    return total === 1 ? t("1 reply") : t("{count} replies").replace("{count}", count(total, language))
  }

  const reactions = [
    { emoji: "👍", label: "Thumbs up" },
    { emoji: "🎉", label: "Celebrate" },
    { emoji: "✅", label: "Agreed" },
    { emoji: "❤️", label: "Heart" },
  ] as const
</script>

<script lang="ts">
  import { MessageSquare, SmilePlus } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import { conversationPath } from "./chat-data"
  import AttachmentLinks from "./comms-attachment-links.svelte"
  import type { ChatMessage, Conversation } from "./data"
  import { localeForLanguage } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  let { conversation, message, replies, canPost, inThread }: {
    conversation: Conversation
    message: ChatMessage
    replies: ChatMessage[]
    canPost: boolean
    inThread: boolean
  } = $props()

  const store = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = useT()
  const author = $derived(store.state.team.find((person) => person.id === message.authorId))
  const actor = $derived(me(store.state)?.id)
  const time = $derived(new Intl.DateTimeFormat(localeForLanguage(language()), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(message.at)))
  const threadLink = $derived(linkProps(router, conversationPath(conversation) + "?thread=" + encodeURIComponent(message.id)))
  const canOpenThread = $derived(!inThread && (canPost || replies.length > 0))
  const react = (emoji: string) => store.actions.reactToMessage(conversation.id, message.id, emoji)
</script>

<article class="flex min-w-0 items-start gap-3">
  <PersonAvatar person={author} size="md" />
  <div class="flex min-w-0 flex-1 flex-col items-start gap-1.5">
    <header class="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <bdi class="max-w-full truncate text-[13px] font-semibold">{author?.name}</bdi>
      <time datetime={message.at} class="text-[11.5px] text-muted-foreground tabular-nums">{time}</time>
    </header>
    {#if message.body}<p class="max-w-xl whitespace-pre-wrap wrap-anywhere text-start text-[13px] leading-5" dir="auto">{message.body}</p>{/if}
    <AttachmentLinks files={message.attachments} />
    {#if message.reactions.length > 0 || canPost || canOpenThread}
      <div class="flex flex-wrap items-center gap-1">
        {#each message.reactions as reaction (reaction.emoji)}
          {@const selected = !!actor && reaction.memberIds.includes(actor)}
          {@const label = reactions.find((entry) => entry.emoji === reaction.emoji)?.label}
          {@const total = count(reaction.memberIds.length, language())}
          <Button
            size="sm"
            variant={selected ? "default" : "ghost"}
            class={cn("h-7 gap-1.5 rounded-full bg-accent/55 px-2 text-[12px]", selected && "text-[var(--chart-1)] ring-1 ring-inset ring-[var(--chart-1)]")}
            aria-pressed={selected}
            aria-label={(label ? t(label) : reaction.emoji) + " · " + total}
            disabled={!canPost}
            onclick={() => react(reaction.emoji)}
          >
            <span aria-hidden="true">{reaction.emoji}</span><bdi aria-hidden="true">{total}</bdi>
          </Button>
        {/each}
        {#if canPost}
          <Menu>
            <MenuTrigger aria-label={t("Add reaction")}>
              {#snippet render({ props })}
                <Button {...props} size="icon-sm" variant="ghost" class="bg-none! text-muted-foreground shadow-none!"><SmilePlus {...icon} /></Button>
              {/snippet}
            </MenuTrigger>
            <MenuContent align="start" class="w-40">
              {#each reactions as { emoji, label } (emoji)}
                <MenuItem value={emoji} onSelect={() => react(emoji)}>
                  <span aria-hidden="true" class="me-2">{emoji}</span>{t(label)}
                </MenuItem>
              {/each}
            </MenuContent>
          </Menu>
        {/if}
        {#if canOpenThread}
          <LinkButton size="sm" variant="ghost" aria-label={replies.length ? undefined : t("Reply in thread")}
            class={cn("h-7 gap-1.5 bg-none! px-2 text-[11.5px] shadow-none!", replies.length ? "text-[var(--chart-1)]" : "text-muted-foreground")}
            link={threadLink}>
            <MessageSquare {...icon} class="size-3.5!" />
            {replies.length ? replyCount(t, language(), replies.length) : t("Reply")}
          </LinkButton>
        {/if}
      </div>
    {/if}
  </div>
</article>
