"use client"

import { ArrowLeft, Hash, LockKeyhole, MessageSquare, Plus, Search, Users } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Item } from "@/components/ui/item"
import { cn } from "@/lib/utils"

import { canViewConversation, conversationPath, isChannel } from "./chat-data"
import { ChatMessages, ChatThread, MessageComposer } from "./chat-messages"
import type { Conversation, Member } from "./data"
import { ErrorPage } from "./errors"
import { localeForLanguage } from "./format"
import { useLanguage, useT } from "./i18n"
import { Choice, LabelledField, PageHeader, PersonAvatar, icon, pageStack } from "./kit"
import { linkProps, useLink, useRouter, type RouteDef } from "./router"
import { can, me, useStore } from "./store"

export const chatRoutes: RouteDef[] = [
  { pattern: "/chat", title: "Chat", permission: "chat:read", render: () => <ChatPage /> },
  { pattern: "/chat/channels/:id", title: "Channel", permission: "chat:read", crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Channel" }], render: ({ params }) => <ChatPage id={params.id} kind="channel" /> },
  { pattern: "/chat/dm/:id", title: "Direct message", permission: "chat:read", crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Direct message" }], render: ({ params }) => <ChatPage id={params.id} kind="dm" /> },
]

function ChatPage({ id, kind }: { id?: string; kind?: "channel" | "dm" }) {
  const { state } = useStore()
  const t = useT()
  const [query, setQuery] = React.useState("")
  const [composing, setComposing] = React.useState(false)
  const memberId = me(state)?.id
  const writable = can(state, "chat:write")
  const visible = (row: Conversation) => canViewConversation(row, memberId)
  const channels = state.channels.filter(visible)
  const dms = state.directMessages.filter(visible)
  const active = id ? (kind === "dm" ? dms : channels).find((row) => row.id === id) : channels[0]
  if (id && !active) return <ErrorPage code="404" />

  return (
    <div className={pageStack}>
      <header>
        <PageHeader title={t("Chat")} actions={writable && !id && (
          <Button variant="primary" onClick={() => setComposing(true)}>
            <Plus {...icon} />{t("New direct message")}
          </Button>
        )} />
      </header>
      <div className="grid h-[calc(var(--fd-viewport-bottom,100dvh)-10rem-var(--fd-ask-dock))] min-h-[430px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl bg-card shadow-[0_0_0_1px_var(--border)] md:h-[calc(var(--fd-viewport-bottom,100dvh)-11rem-var(--fd-ask-dock))] md:min-h-[520px] md:grid-cols-[minmax(190px,24%)_minmax(0,1fr)]">
        <ChatDirectory channels={channels} dms={dms} active={active} explicit={!!id} query={query} setQuery={setQuery} />
        {active ? <ConversationPanel key={active.id} conversation={active} explicit={!!id} /> : (
          <Empty className="max-md:hidden">
            <EmptyHeader>
              <EmptyMedia variant="icon"><MessageSquare {...icon} /></EmptyMedia>
              <EmptyTitle>{t("Choose a conversation")}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </div>
      {composing && writable && <NewDirectMessage onClose={() => setComposing(false)} />}
    </div>
  )
}

function ChatDirectory({ channels, dms, active, explicit, query, setQuery }: {
  channels: Conversation[]
  dms: Conversation[]
  active?: Conversation
  explicit: boolean
  query: string
  setQuery: (value: string) => void
}) {
  const language = useLanguage()
  const t = useT()
  const router = useRouter()
  const { state } = useStore()
  const memberId = me(state)?.id
  const queryKey = query.trim().toLocaleLowerCase(language)
  const rows = [...channels, ...dms]
  const matches = (value: string) => value.toLocaleLowerCase(language).includes(queryKey)
  const conversationHits = queryKey ? rows.filter((row) =>
    matches(conversationName(row, state.team, memberId)) || (isChannel(row) && matches(`#${row.name} ${row.description}`))
  ) : []
  const messageHits = queryKey ? rows.flatMap((row) => row.messages.flatMap((message) => {
    if (![message.body, ...message.attachments.map((file) => file.name)].some(matches)) return []
    const params = new URLSearchParams({ message: message.id })
    if (message.replyToId) params.set("thread", message.replyToId)
    return [{ row, message, to: `${conversationPath(row)}?${params}` }]
  })).sort((a, b) => b.message.at.localeCompare(a.message.at)) : []

  const group = (title: "Channels" | "Direct messages" | "Conversations", list: Conversation[]) => list.length > 0 && (
    <div>
      <h2 className="px-2.5 pt-2 pb-1.5 text-[11.5px] font-semibold text-muted-foreground">{t(title)}</h2>
      <ul className="flex flex-col gap-0.5">
        {list.map((row) => {
          const selected = row.id === active?.id
          return (
            <li key={row.id}>
              <Item
                size="sm"
                className={cn(
                  "min-h-9 rounded-[9px] text-start! data-[size=sm]:gap-2.5 data-[size=sm]:px-2.5 data-[size=sm]:py-1.5",
                  selected && (explicit ? "[--item-face:var(--accent)]" : "md:[--item-face:var(--accent)]"),
                )}
                aria-current={selected && explicit ? "page" : undefined}
                render={<a {...linkProps(router, conversationPath(row))} />}
              >
                <ConversationMark conversation={row} />
                <span className={cn("min-w-0 flex-1 truncate text-[13px]", row.unread ? "font-semibold" : "font-medium")}>
                  <bdi>{conversationName(row, state.team, memberId)}</bdi>
                </span>
                {row.unread > 0 && (
                  <span className="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-primary px-1 text-[10.5px] font-semibold text-primary-foreground tabular-nums">
                    <span className="sr-only">{t("Unread messages")} </span>
                    {new Intl.NumberFormat(localeForLanguage(language)).format(row.unread)}
                  </span>
                )}
              </Item>
            </li>
          )
        })}
      </ul>
    </div>
  )

  return (
    <nav aria-label={t("Conversations")} className={cn("flex min-h-0 min-w-0 flex-col border-border md:border-e", explicit && "max-md:hidden")}>
      <div className="border-b border-border p-3">
        <InputGroup className="w-full">
          <InputGroupAddon><Search {...icon} /></InputGroupAddon>
          <InputGroupInput type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("Search chat")} placeholder={t("Search chat")} dir="auto" />
        </InputGroup>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2">
        {queryKey ? (
          <>
            {group("Conversations", conversationHits)}
            {messageHits.length > 0 && (
              <div>
                <h2 className="px-2.5 pt-2 pb-1.5 text-[11.5px] font-semibold text-muted-foreground">{t("Messages")}</h2>
                <ul className="flex flex-col gap-0.5">
                  {messageHits.map(({ row, message, to }) => (
                    <li key={message.id}>
                      <Item size="sm" className="rounded-[9px] text-start! data-[size=sm]:gap-2.5 data-[size=sm]:px-2.5 data-[size=sm]:py-2" render={<a {...linkProps(router, to)} />}>
                        <MessageSquare {...icon} className="shrink-0 text-muted-foreground" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate text-[12.5px] font-semibold"><bdi>{isChannel(row) ? "#" : ""}{conversationName(row, state.team, memberId)}</bdi></span>
                          <span className="truncate text-[12px] text-muted-foreground"><bdi>{[message.body, ...message.attachments.map((file) => file.name)].filter(Boolean).join(" · ")}</bdi></span>
                        </span>
                      </Item>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!conversationHits.length && !messageHits.length && (
              <Empty className="px-3 py-8">
                <EmptyHeader>
                  <EmptyTitle>{t("No matches")}</EmptyTitle>
                  <EmptyDescription>{t("Try a name, channel, or word from a message.")}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </>
        ) : (
          <>
            {group("Channels", channels)}
            {group("Direct messages", dms)}
          </>
        )}
      </div>
    </nav>
  )
}

function conversationName(conversation: Conversation, team: Member[], memberId?: string) {
  if (isChannel(conversation)) return conversation.name
  return team.find((person) => person.id !== memberId && conversation.memberIds.includes(person.id))?.name ?? conversation.name
}

function ConversationMark({ conversation, large = false }: { conversation: Conversation; large?: boolean }) {
  const { state } = useStore()
  const t = useT()
  if (isChannel(conversation)) {
    const Glyph = conversation.private ? LockKeyhole : Hash
    return (
      <span title={conversation.private ? t("Private channel") : undefined} className={cn("grid shrink-0 place-items-center text-muted-foreground", large ? "size-9 rounded-[10px] bg-accent text-foreground" : "size-5")}>
        <Glyph {...icon} />
      </span>
    )
  }
  const other = state.team.find((person) => person.id !== me(state)?.id && conversation.memberIds.includes(person.id))
  return <PersonAvatar person={other} size={large ? "md" : "sm"} />
}

function ConversationPanel({ conversation, explicit }: { conversation: Conversation; explicit: boolean }) {
  const language = useLanguage()
  const t = useT()
  const { state, actions } = useStore()
  const router = useRouter()
  const [membersOpen, setMembersOpen] = React.useState(false)
  const channel = isChannel(conversation) ? conversation : undefined
  const activeId = me(state)?.id
  const canPost = can(state, "chat:write")
  const members = conversation.memberIds.flatMap((id) => state.team.find((person) => person.id === id) ?? [])
  const name = conversationName(conversation, state.team, activeId)
  const label = channel ? `#${name}` : name
  const threadId = router.query.get("thread")
  const thread = conversation.messages.find((message) => message.id === threadId && !message.replyToId)
  const target = router.query.get("message")
  const back = useLink("/chat")
  const titleId = React.useId()

  React.useEffect(() => {
    if (explicit && conversation.unread) actions.readConversation(conversation.id)
  }, [actions, conversation.id, conversation.unread, explicit])

  return (
    <section aria-labelledby={titleId} className={cn("flex min-h-0 min-w-0 flex-col", !explicit && "max-md:hidden")}>
      <header className="flex items-center gap-3 border-b border-border p-3 sm:px-4">
        {explicit && (
          <Button variant="ghost" size="icon" aria-label={t("Back to chat")} className="md:hidden rtl:-scale-x-100" render={<a {...back} />}>
            <ArrowLeft {...icon} />
          </Button>
        )}
        <ConversationMark conversation={conversation} large />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="flex min-w-0 text-[14px] leading-5 font-semibold"><bdi className="min-w-0 truncate">{label}</bdi></h2>
          <p className="flex min-w-0 text-[12px] leading-4 text-muted-foreground"><bdi className="min-w-0 truncate">{channel?.description ?? members.find((person) => person.id !== activeId)?.title}</bdi></p>
        </div>
        <Button aria-label={t("View members")} size="sm" onClick={() => setMembersOpen(true)}>
          <Users {...icon} />
          <span className="hidden lg:inline">{t("Members")}</span>
          <span className="tabular-nums">{new Intl.NumberFormat(localeForLanguage(language)).format(members.length)}</span>
        </Button>
      </header>
      <ChatMessages conversation={conversation} target={thread ? null : target} unread={conversation.unread} canPost={canPost} />
      {canPost ? <MessageComposer conversation={conversation} label={label} /> : (
        <p className="border-t border-border p-3 ps-4 text-[13px] text-muted-foreground">{t("You can read this conversation but not post in it.")}</p>
      )}
      <Dialog open={membersOpen} onOpenChange={setMembersOpen}>
        <DialogBackdrop />
        <DialogContent>
          <DialogHeader className="pe-8">
            <DialogTitle>{t("Members")}</DialogTitle>
            <DialogDescription><bdi>{label}</bdi></DialogDescription>
          </DialogHeader>
          <DialogClose variant="icon" aria-label={t("Close")} className="rtl:right-auto rtl:left-3.5" />
          <ul className="mt-3 max-h-[64dvh] divide-y divide-border overflow-y-auto">
            {members.map((person) => (
              <li key={person.id}>
                <Item size="sm" className="gap-3 px-0 py-2.5">
                  <PersonAvatar person={person} size="md" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[13px] font-medium"><bdi>{person.name}</bdi></span>
                    <span className="truncate text-[12px] text-muted-foreground"><bdi>{person.title}</bdi></span>
                  </span>
                </Item>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
      {thread && <ChatThread key={thread.id} conversation={conversation} root={thread} label={label} target={target} canPost={canPost} />}
    </section>
  )
}

function NewDirectMessage({ onClose }: { onClose: () => void }) {
  const t = useT()
  const router = useRouter()
  const { state, actions } = useStore()
  const [other, setOther] = React.useState<string | null>(null)
  const [error, setError] = React.useState("")
  const memberId = me(state)?.id
  const available = state.team
    .filter((member) => member.id !== memberId && member.status === "active")
    .map((member) => ({ value: member.id, label: member.name }))
    .sort((a, b) => a.label.localeCompare(b.label))

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={(event) => {
          event.preventDefault()
          if (!other) return
          try {
            const id = actions.startDirectMessage(other)
            onClose()
            router.navigate(`/chat/dm/${encodeURIComponent(id)}`)
          } catch (error) {
            setError(error instanceof Error ? error.message : t("The message couldn’t be sent. Try again."))
          }
        }}>
          <DialogHeader>
            <DialogTitle>{t("New direct message")}</DialogTitle>
          </DialogHeader>
          <LabelledField label={t("Choose a teammate")} error={error}>
            <Choice label={t("Choose a teammate")} placeholder={t("Choose a teammate")} value={other} onChange={(value) => { setError(""); setOther(value) }} options={available} />
          </LabelledField>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button variant="primary" type="submit" disabled={!other}>{t("Open conversation")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
