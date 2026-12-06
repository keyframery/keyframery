<script lang="ts">
  import { ArrowLeft, Users } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Item } from "$lib/components/keyframery/item"
  import { cn } from "$lib/utils"

  import ConversationMark from "./chat-conversation-mark.svelte"
  import { isChannel } from "./chat-data"
  import { conversationName } from "./chat-directory.svelte"
  import MessageComposer from "./chat-message-composer.svelte"
  import ChatMessages from "./chat-messages.svelte"
  import ChatThread from "./chat-thread.svelte"
  import type { Conversation } from "./data"
  import { count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, me, useStore } from "./store.svelte"

  let { conversation, explicit }: { conversation: Conversation; explicit: boolean } = $props()
  const language = useLanguage()
  const t = useT()
  const store = useStore()
  const router = useRouter()
  const titleId = $props.id()
  let membersOpen = $state(false)
  const channel = $derived(isChannel(conversation) ? conversation : undefined)
  const activeId = $derived(me(store.state)?.id)
  const canPost = $derived(can(store.state, "chat:write"))
  const members = $derived(conversation.memberIds.flatMap((id) => store.state.team.find((person) => person.id === id) ?? []))
  const name = $derived(conversationName(conversation, store.state.team, activeId))
  const label = $derived(channel ? "#" + name : name)
  const threadId = $derived(router.query.get("thread"))
  const thread = $derived(conversation.messages.find((message) => message.id === threadId && !message.replyToId))
  const target = $derived(router.query.get("message"))
  const back = linkProps(router, "/chat")

  $effect(() => {
    if (explicit && conversation.unread) store.actions.readConversation(conversation.id)
  })
</script>

<section aria-labelledby={titleId} class={cn("flex min-h-0 min-w-0 flex-col", !explicit && "max-md:hidden")}>
  <header class="flex items-center gap-3 border-b border-border p-3 sm:px-4">
    {#if explicit}
      <LinkButton variant="ghost" size="icon" aria-label={t("Back to chat")} class="md:hidden rtl:-scale-x-100" link={back}>
        <ArrowLeft {...icon} />
      </LinkButton>
    {/if}
    <ConversationMark {conversation} large />
    <div class="min-w-0 flex-1">
      <h2 id={titleId} class="flex min-w-0 text-[14px] leading-5 font-semibold"><bdi class="min-w-0 truncate">{label}</bdi></h2>
      <p class="flex min-w-0 text-[12px] leading-4 text-muted-foreground"><bdi class="min-w-0 truncate">{channel?.description ?? members.find((person) => person.id !== activeId)?.title}</bdi></p>
    </div>
    <Button aria-label={t("View members")} size="sm" onclick={() => { membersOpen = true }}>
      <Users {...icon} />
      <span class="hidden lg:inline">{t("Members")}</span>
      <span class="tabular-nums">{count(members.length, language())}</span>
    </Button>
  </header>
  <ChatMessages {conversation} target={thread ? null : target} unread={conversation.unread} {canPost} />
  {#if canPost}
    <MessageComposer {conversation} {label} />
  {:else}
    <p class="border-t border-border p-3 ps-4 text-[13px] text-muted-foreground">{t("You can read this conversation but not post in it.")}</p>
  {/if}
  <Dialog open={membersOpen} onOpenChange={(open) => { membersOpen = open }}>
    <DialogBackdrop />
    <DialogContent>
      <DialogHeader class="pe-8">
        <DialogTitle>{t("Members")}</DialogTitle>
        <DialogDescription><bdi>{label}</bdi></DialogDescription>
      </DialogHeader>
      <DialogClose variant="icon" aria-label={t("Close")} class="rtl:right-auto rtl:left-3.5" />
      <ul class="mt-3 max-h-[64dvh] divide-y divide-border overflow-y-auto">
        {#each members as person (person.id)}
          <li>
            <Item size="sm" class="gap-3 px-0 py-2.5">
              <PersonAvatar {person} size="md" />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="truncate text-[13px] font-medium"><bdi>{person.name}</bdi></span>
                <span class="truncate text-[12px] text-muted-foreground"><bdi>{person.title}</bdi></span>
              </span>
            </Item>
          </li>
        {/each}
      </ul>
    </DialogContent>
  </Dialog>
  {#if thread}
    {#key thread.id}<ChatThread {conversation} root={thread} {label} {target} {canPost} />{/key}
  {/if}
</section>
