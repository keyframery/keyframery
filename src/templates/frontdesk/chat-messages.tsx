"use client"

import { localeForLanguage } from "./format"

import { ArrowUp, MessageSquare, SmilePlus } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerViewport } from "@/components/ui/message-scroller"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { useAskViewport } from "./ask-viewport"
import { conversationPath } from "./chat-data"
import { AttachmentInput, AttachmentLinks, attachmentFromFile } from "./comms-attachments"
import type { ChatMessage, Conversation } from "./data"
import { type Message, useLanguage, useT } from "./i18n"
import { PersonAvatar, icon } from "./kit"
import { linkProps, useRouter } from "./router"
import { me, useStore } from "./store"

const reactions = [
  { emoji: "👍", label: "Thumbs up" },
  { emoji: "🎉", label: "Celebrate" },
  { emoji: "✅", label: "Agreed" },
  { emoji: "❤️", label: "Heart" },
] as const

export function ChatMessages({ conversation, root, target, unread = 0, canPost }: {
  conversation: Conversation
  root?: ChatMessage
  target: string | null
  unread?: number
  canPost: boolean
}) {
  const language = useLanguage()
  const t = useT()
  const { state } = useStore()
  const actor = me(state)?.id
  const targetRef = React.useRef<HTMLDivElement>(null)
  const messages = root
    ? [root, ...conversation.messages.filter((message) => message.replyToId === root.id)]
    : conversation.messages.filter((message) => !message.replyToId)
  const [firstUnreadId] = React.useState(() => unread > 0 ? messages[Math.max(0, messages.length - unread)]?.id : undefined)
  const day = new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "medium", timeZone: "UTC" })

  React.useEffect(() => {
    if (!target) return
    const frame = requestAnimationFrame(() => targetRef.current?.scrollIntoView({ block: "nearest" }))
    return () => cancelAnimationFrame(frame)
  }, [target])

  return (
    <MessageScroller stickToEnd={!root && !target} className="min-h-0 flex-1">
      <MessageScrollerViewport aria-label={t("Messages")}>
        <MessageScrollerContent className="justify-start gap-2.5 px-3 py-3 sm:px-4">
          {messages.length ? messages.map((message, index) => {
            const currentDay = message.at.slice(0, 10)
            const newDay = currentDay !== messages[index - 1]?.at.slice(0, 10)
            const replies = !root ? conversation.messages.filter((item) => item.replyToId === message.id) : []
            return (
              <MessageScrollerItem key={message.id} value={message.id} follow={message.authorId === actor}>
                {!root && newDay && <TimelineDivider>{day.format(new Date(message.at))}</TimelineDivider>}
                {message.id === firstUnreadId && <TimelineDivider unread>{t("New messages")}</TimelineDivider>}
                <div
                  ref={message.id === target ? targetRef : undefined}
                  className={cn("rounded-[10px] px-2 py-1.5 sm:py-2", message.id === target && "bg-accent ring-1 ring-inset ring-border")}
                >
                  <MessageRow conversation={conversation} message={message} replies={replies} canPost={canPost} inThread={!!root} />
                </div>
                {root && index === 0 && messages.length > 1 && (
                  <TimelineDivider>{replyCount(t, language, messages.length - 1)}</TimelineDivider>
                )}
              </MessageScrollerItem>
            )
          }) : (
            <Empty className="min-h-48">
              <EmptyHeader>
                <EmptyMedia variant="icon"><MessageSquare {...icon} /></EmptyMedia>
                <EmptyTitle>{t("No messages yet")}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      <MessageScrollerButton className="rtl:-translate-x-1/2">{t("Jump to latest")}</MessageScrollerButton>
    </MessageScroller>
  )
}

function TimelineDivider({ children, unread = false }: { children: React.ReactNode; unread?: boolean }) {
  return (
    <div className={cn("mb-1.5 flex items-center gap-3 text-[11.5px] font-medium", unread ? "text-[var(--chart-1)]" : "text-muted-foreground")}>
      <span aria-hidden className={cn("h-px flex-1", unread ? "bg-[var(--chart-1)] opacity-25" : "bg-border")} />
      <span>{children}</span>
      <span aria-hidden className={cn("h-px flex-1", unread ? "bg-[var(--chart-1)] opacity-25" : "bg-border")} />
    </div>
  )
}

function replyCount(t: (key: Message) => string, language: ReturnType<typeof useLanguage>, count: number) {
  return count === 1
    ? t("1 reply")
    : t("{count} replies").replace("{count}", new Intl.NumberFormat(localeForLanguage(language)).format(count))
}

function MessageRow({ conversation, message, replies, canPost, inThread }: {
  conversation: Conversation
  message: ChatMessage
  replies: ChatMessage[]
  canPost: boolean
  inThread: boolean
}) {
  const { state, actions } = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = useT()
  const author = state.team.find((person) => person.id === message.authorId)
  const actor = me(state)?.id
  const time = new Intl.DateTimeFormat(localeForLanguage(language), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(message.at))
  const threadHref = `${conversationPath(conversation)}?thread=${encodeURIComponent(message.id)}`
  const canOpenThread = !inThread && (canPost || replies.length > 0)
  const react = (emoji: string) => actions.reactToMessage(conversation.id, message.id, emoji)

  return (
    <article className="flex min-w-0 items-start gap-3">
      <PersonAvatar person={author} size="md" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <header className="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <bdi className="max-w-full truncate text-[13px] font-semibold">{author?.name}</bdi>
          <time dateTime={message.at} className="text-[11.5px] text-muted-foreground tabular-nums">{time}</time>
        </header>
        {message.body && <p className="max-w-xl whitespace-pre-wrap wrap-anywhere text-start text-[13px] leading-5" dir="auto">{message.body}</p>}
        <AttachmentLinks files={message.attachments} />
        {(message.reactions.length > 0 || canPost || canOpenThread) && (
          <div className="flex flex-wrap items-center gap-1">
            {message.reactions.map((reaction) => {
              const selected = !!actor && reaction.memberIds.includes(actor)
              const label = reactions.find((entry) => entry.emoji === reaction.emoji)?.label
              return (
                <Button
                  key={reaction.emoji}
                  size="sm"
                  variant={selected ? "default" : "ghost"}
                  className={cn("h-7 gap-1.5 rounded-full bg-accent/55 px-2 text-[12px]", selected && "text-[var(--chart-1)] ring-1 ring-inset ring-[var(--chart-1)]")}
                  aria-pressed={selected}
                  aria-label={`${label ? t(label) : reaction.emoji} · ${new Intl.NumberFormat(localeForLanguage(language)).format(reaction.memberIds.length)}`}
                  disabled={!canPost}
                  onClick={() => react(reaction.emoji)}
                >
                  <span aria-hidden>{reaction.emoji}</span>
                  <bdi aria-hidden>{new Intl.NumberFormat(localeForLanguage(language)).format(reaction.memberIds.length)}</bdi>
                </Button>
              )
            })}
            {canPost && (
              <Menu>
                <MenuTrigger render={<Button size="icon-sm" variant="ghost" className="bg-none! text-muted-foreground shadow-none!" aria-label={t("Add reaction")} />}>
                  <SmilePlus {...icon} />
                </MenuTrigger>
                <MenuContent align="start" className="w-40">
                  {reactions.map(({ emoji, label }) => (
                    <MenuItem key={emoji} value={emoji} onClick={() => react(emoji)}>
                      <span aria-hidden className="me-2">{emoji}</span>{t(label)}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            )}
            {canOpenThread && (
              <Button
                size="sm"
                variant="ghost"
                aria-label={replies.length ? undefined : t("Reply in thread")}
                className={cn("h-7 gap-1.5 bg-none! px-2 text-[11.5px] shadow-none!", replies.length ? "text-[var(--chart-1)]" : "text-muted-foreground")}
                render={<a {...linkProps(router, threadHref)} />}
              >
                <MessageSquare {...icon} className="size-3.5!" />
                {replies.length ? replyCount(t, language, replies.length) : t("Reply")}
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

/** Sample presence: after you post, someone else in the conversation starts typing for a moment.
    A real workspace replaces this with typing events from its realtime channel. */
function useTypingPresence(conversation: Conversation) {
  const { state } = useStore()
  const actor = me(state)?.id
  const [typist, setTypist] = React.useState<string | null>(null)
  const timers = React.useRef<number[]>([])
  // send() awaits the attachment read before it nudges, so the composer may be gone by then.
  const mounted = React.useRef(false)
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      timers.current.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])
  const others = conversation.memberIds.filter((id) => id !== actor)
  const nudge = React.useCallback(() => {
    if (!mounted.current) return
    const id = others[conversation.messages.length % Math.max(others.length, 1)]
    const name = state.team.find((person) => person.id === id)?.name
    if (!name) return
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = [
      window.setTimeout(() => setTypist(name), 700),
      window.setTimeout(() => setTypist(null), 3600),
    ]
  }, [others, conversation.messages.length, state.team])
  return [typist, nudge] as const
}

export function MessageComposer({ conversation, label, replyToId }: { conversation: Conversation; label: string; replyToId?: string }) {
  const { actions } = useStore()
  const t = useT()
  const [body, setBody] = React.useState("")
  const [files, setFiles] = React.useState<File[]>([])
  const [typist, nudgeTypist] = useTypingPresence(conversation)
  const [sending, setSending] = React.useState(false)
  const [error, setError] = React.useState(false)
  const text = body.trim()
  const prompt = t(replyToId ? "Write a reply" : "Write a message")
  const composer = React.useRef<HTMLFormElement>(null)
  const { width, height } = useAskViewport()
  const previousViewport = React.useRef({ width, height })
  React.useLayoutEffect(() => {
    const previous = previousViewport.current
    previousViewport.current = { width, height }
    if (width !== previous.width || height >= previous.height) return
    const form = composer.current
    const scroller = form?.closest<HTMLElement>("[data-fd-scroll]")
    if (!form || !scroller || !form.contains(document.activeElement)) return
    // A keyboard can shrink the dock after the browser has already revealed the focused field.
    const padding = parseFloat(getComputedStyle(scroller).scrollPaddingBottom) || 0
    const below = form.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + padding
    if (below > 0) scroller.scrollBy({ top: below })
  }, [width, height])

  async function send() {
    if ((!text && !files.length) || sending) return
    setSending(true)
    setError(false)
    try {
      const attachments = await Promise.all(files.map(attachmentFromFile))
      actions.postMessage(conversation.id, text, { attachments, replyToId })
      setBody("")
      setFiles([])
      nudgeTypist()
    } catch {
      setError(true)
    } finally {
      setSending(false)
    }
  }

  return (
    <form ref={composer} className="flex shrink-0 flex-col gap-2 border-t border-border p-3 sm:px-4" onSubmit={(event) => { event.preventDefault(); void send() }}>
      <Textarea
        aria-label={prompt}
        placeholder={prompt}
        rows={2}
        dir="auto"
        className="min-h-14 resize-none"
        readOnly={sending}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }}
      />
      <div className="flex items-start gap-2">
        <div className={cn("min-w-0", files.length > 0 ? "flex-1" : "shrink-0")} inert={sending}>
          <AttachmentInput files={files} onChange={setFiles} compact />
        </div>
        <span role="status" className="flex min-w-0 items-center gap-1.5 pt-2.5 text-[11.5px] leading-4 text-muted-foreground">
          {typist && <>
            <span aria-hidden className="flex gap-0.5">
              {[0, 1, 2].map((dot) => <span key={dot} className="size-1 rounded-full bg-current motion-safe:animate-pulse" style={{ animationDelay: `${dot * 160}ms` }} />)}
            </span>
            <bdi className="truncate">{t("{name} is typing…").replace("{name}", typist)}</bdi>
          </>}
        </span>
        <Button
          variant="primary"
          type="submit"
          size="sm"
          className="ms-auto mt-1"
          aria-busy={sending}
          disabled={sending || (!text && !files.length)}
          data-agent-confirm={`Sends a message to ${label}: ${text || files.map((file) => file.name).join(", ")}`}
        >
          <ArrowUp {...icon} />{t("Send")}
        </Button>
      </div>
      {error && <p role="alert" className="text-[12px] text-destructive">{t("The message couldn’t be sent. Try again.")}</p>}
    </form>
  )
}

export function ChatThread({ conversation, root, label, target, canPost }: {
  conversation: Conversation
  root: ChatMessage
  label: string
  target: string | null
  canPost: boolean
}) {
  const router = useRouter()
  const t = useT()
  return (
    <Dialog open onOpenChange={(open) => {
      if (!open) router.setQuery({ thread: null, message: null })
    }}>
      <DialogBackdrop />
      <DialogContent className="flex h-[min(580px,calc(100dvh-32px))] flex-col overflow-hidden [--dialog-padding:0px] [--dialog-width:560px]">
        <DialogHeader className="border-b border-border px-4 py-3 pe-12">
          <DialogTitle>{t("Thread")}</DialogTitle>
          <DialogDescription><bdi>{label}</bdi></DialogDescription>
        </DialogHeader>
        <DialogClose variant="icon" aria-label={t("Close")} className="rtl:right-auto rtl:left-3.5" />
        <ChatMessages conversation={conversation} root={root} target={target} canPost={canPost} />
        {canPost && <MessageComposer conversation={conversation} label={label} replyToId={root.id} />}
      </DialogContent>
    </Dialog>
  )
}
