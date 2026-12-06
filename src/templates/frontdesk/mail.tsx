"use client"

import { Archive, Ellipsis, Flag, Inbox, MailOpen, Paperclip, PenLine, Reply, Send, Star, Tag, Trash2 } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Item } from "@/components/ui/item"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { RichTextEditor, RichTextEditorViewport } from "@/components/ui/rich-text-editor"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { AttachmentLinks } from "./comms-attachments"
import type { MailFolderId, MailLabel, MailMessage, MailThread } from "./data"
import { frontdeskEditorLabels } from "./editor-strings"
import { ErrorPage } from "./errors"
import { count, localeForLanguage } from "./format"
import { type Message, translate, useLanguage, useT } from "./i18n"
import { Choice, icon, PageHeader, pageStack, PersonAvatar } from "./kit"
import { type ComposeMail, escapeMailText, MailCompose, mailText } from "./mail-compose"
import { counterpart, inMailbox, mailboxFolder, sentBy, visibleAddresses } from "./mail-data"
import { linkProps, type RouteDef, useRouter } from "./router"
import { can, me, useStore } from "./store"

const folderNames = {
  inbox: "Inbox", starred: "Starred", sent: "Sent", drafts: "Drafts",
  archive: "Archived", spam: "Spam", trash: "Trash",
} satisfies Record<MailFolderId, Message>

const folderIcons = {
  inbox: Inbox, starred: Star, sent: Send, drafts: PenLine, archive: Archive, spam: Flag, trash: Trash2,
}

function mailPath(folder: MailFolderId, label?: string, id?: string) {
  const query = new URLSearchParams()
  if (folder !== "inbox" && !label) query.set("folder", folder)
  if (label) query.set("label", label)
  const suffix = query.toString()
  return `/mail${id ? `/${encodeURIComponent(id)}` : ""}${suffix ? `?${suffix}` : ""}`
}

function inFolder(thread: MailThread, folder: MailFolderId, email: string | undefined) {
  const shown = mailboxFolder(thread, email)
  if (folder === "starred") return thread.starred && shown !== "trash" && shown !== "spam"
  if (folder === "sent") return sentBy(thread, email) && shown !== "drafts" && shown !== "trash" && shown !== "spam"
  return shown === folder
}

function useMailPeople() {
  const { state } = useStore()
  return (email?: string) => state.contacts.find((person) => person.email === email)
    ?? state.team.find((person) => person.email === email)
    ?? { name: email ?? "" }
}

function MailLabelBadge({ label }: { label: MailLabel }) {
  const language = useLanguage()
  return (
    <Badge variant="outline" className="max-w-full gap-1.5 text-[11px]">
      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: label.color }} />
      <span className="min-w-0 truncate">{translate(language, label.name)}</span>
    </Badge>
  )
}

function MailPage({ id }: { id?: string }) {
  const router = useRouter()
  const { state, actions } = useStore()
  const t = useT()
  const language = useLanguage()
  const who = useMailPeople()
  const email = me(state)?.email
  const writable = can(state, "mail:write")
  const mailbox = state.mailThreads.filter((thread) => inMailbox(thread, email))
  const active = mailbox.find((thread) => thread.id === id)
  const label = state.mailLabels.find((row) => row.id === router.query.get("label"))
  const folder = state.mailFolders.find((row) => row.id === router.query.get("folder"))?.id ?? (active ? mailboxFolder(active, email) : "inbox")
  const back = mailPath(folder, label?.id)
  const [search, setSearch] = React.useState("")
  const [selected, setSelected] = React.useState<string[]>([])
  const [compose, setCompose] = React.useState<ComposeMail | null>(null)
  const [removing, setRemoving] = React.useState<{ ids: string[]; permanent: boolean } | null>(null)
  const opened = React.useRef<string | undefined>(undefined)

  React.useEffect(() => {
    if (opened.current === active?.id) return
    opened.current = active?.id
    if (active?.unread) actions.markMailRead(active.id)
  }, [active?.id, active?.unread, actions])

  React.useEffect(() => { setSelected([]) }, [folder, label?.id, search])

  if (id && !active) return <ErrorPage code="404" />

  const query = search.trim().toLocaleLowerCase(language)
  const scopes = mailbox.filter((thread) => label
    ? thread.labelIds.includes(label.id) && thread.folder !== "trash" && thread.folder !== "spam"
    : inFolder(thread, folder, email))
  // Search what this person can see: Bcc addresses only on messages they sent.
  const list = scopes.filter((thread) => !query || [
    thread.subject,
    ...thread.messages.flatMap((entry) => [
      ...visibleAddresses(entry, email).flatMap((address) => [address, who(address).name]),
      mailText(entry.body), ...entry.attachments.map((file) => file.name),
    ]),
  ].some((text) => text.toLocaleLowerCase(language).includes(query)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const visibleSelected = list.filter((thread) => selected.includes(thread.id)).map((thread) => thread.id)
  const everythingSelected = list.length > 0 && visibleSelected.length === list.length
  const unread = mailbox.filter((thread) => mailboxFolder(thread, email) === "inbox" && thread.unread).length
  const options = [
    ...state.mailFolders.map((row) => ({ value: row.id, label: t(folderNames[row.id]) })),
    ...state.mailLabels.map((row) => ({ value: row.id, label: translate(language, row.name) })),
  ]

  function move(ids: string[], target: Exclude<MailFolderId, "starred">) {
    actions.moveMail(ids, target)
    setSelected([])
    if (id && ids.includes(id)) router.navigate(back)
  }

  function remove() {
    if (!removing) return
    if (removing.permanent) actions.deleteMail(removing.ids)
    else actions.moveMail(removing.ids, "trash")
    setSelected([])
    setRemoving(null)
    if (id && removing.ids.includes(id)) router.navigate(back)
  }

  function toggle(id: string, checked: boolean) {
    setSelected((previous) => checked ? [...new Set([...previous, id])] : previous.filter((value) => value !== id))
  }

  const date = new Intl.DateTimeFormat(localeForLanguage(language), { month: "short", day: "numeric", timeZone: "UTC" })

  return (
    <div className={pageStack}>
      <PageHeader
        title={active ? <bdi className="wrap-anywhere">{active.subject || t("Untitled draft")}</bdi> : t("Mail")}
        back={active ? { to: back, label: t("Back to mail") } : undefined}
        actions={writable && !active ? <Button variant="primary" onClick={() => setCompose({ mode: "Compose" })}><PenLine {...icon} />{t("Compose")}</Button> : undefined}
      />

      <div className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[14px] border border-border bg-card md:grid-cols-[10.75rem_minmax(0,1fr)]",
        active && "xl:grid-cols-[10.75rem_minmax(17rem,0.77fr)_minmax(0,1.45fr)]",
      )}>
        <nav aria-label={t("Mail folders")} className="hidden min-w-0 flex-col gap-4 border-e border-border bg-muted/20 p-2.5 md:flex">
          <ul className="flex flex-col gap-0.5">
            {state.mailFolders.map((row) => {
              const Glyph = folderIcons[row.id]
              const current = !label && folder === row.id
              return (
                <li key={row.id}>
                  <Item
                    size="sm" aria-current={current ? "page" : undefined}
                    className={cn("min-w-0 gap-2 rounded-[8px] px-2 py-2 text-[13px]", current ? "bg-accent font-semibold" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground")}
                    render={<a {...linkProps(router, mailPath(row.id))} />}
                  >
                    <Glyph {...icon} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{t(folderNames[row.id])}</span>
                    {row.id === "inbox" && unread > 0 && <bdi className="text-[11px] font-medium tabular-nums">{count(unread, language)}</bdi>}
                  </Item>
                </li>
              )
            })}
          </ul>
          <div className="border-t border-border pt-3">
            <p className="px-2 pb-1 text-[11px] font-medium text-muted-foreground">{t("Labels")}</p>
            <ul className="flex flex-col gap-0.5">
              {state.mailLabels.map((row) => (
                <li key={row.id}>
                  <Item
                    size="sm" aria-current={label?.id === row.id ? "page" : undefined}
                    className={cn("min-w-0 gap-2 rounded-[8px] px-2 py-1.5 text-[13px]", label?.id === row.id ? "bg-accent font-semibold" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground")}
                    render={<a {...linkProps(router, mailPath("inbox", row.id))} />}
                  >
                    <span aria-hidden className="mx-1 size-2 shrink-0 rounded-full" style={{ backgroundColor: row.color }} />
                    <span className="min-w-0 flex-1 truncate">{translate(language, row.name)}</span>
                  </Item>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <section aria-label={t("Conversations")} className={cn(
          "flex h-[calc(100svh-11rem)] min-h-[31rem] min-w-0 flex-col",
          active && "max-xl:hidden xl:border-e xl:border-border",
        )}>
          <header className="flex flex-col gap-2.5 border-b border-border p-3">
            <div className="md:hidden">
              <Choice label={t("Mail folders")} value={label?.id ?? folder} options={options} onChange={(value) => {
                const chosen = state.mailFolders.find((row) => row.id === value)
                router.navigate(chosen ? mailPath(chosen.id) : mailPath("inbox", value))
              }} />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2 md:gap-3">
              <h2 className="me-auto text-[14px] font-semibold max-md:sr-only">{label ? translate(language, label.name) : t(folderNames[folder])}</h2>
              <Input aria-label={t("Search mail")} placeholder={t("Search mail")} type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="min-w-[9rem] flex-1 md:max-w-64" />
            </div>
            {visibleSelected.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("Conversation actions")}>
                <span className="me-auto text-xs text-muted-foreground" role="status">{t("{count} selected").replace("{count}", count(visibleSelected.length, language))}</span>
                <Button size="sm" variant="ghost" onClick={() => setSelected([])}>{t("Clear selection")}</Button>
                {folder !== "trash" && folder !== "archive" && folder !== "drafts" && (
                  <Button size="sm" data-agent-confirm="Archives the selected conversations" onClick={() => move(visibleSelected, "archive")}><Archive {...icon} />{t("Archive")}</Button>
                )}
                <MailActions folder={folder} ids={visibleSelected} onMove={move} onDelete={setRemoving} bulk />
              </div>
            )}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {list.length ? (
              <Table aria-label={t("Conversations")} className="w-full table-fixed [--table-padding:0.65rem]">
                <TableHeader className="bg-muted/25">
                  <TableRow>
                    {writable && (
                      <TableHead className="w-10! ps-3! pe-0!">
                        <Checkbox aria-label={t("Select all conversations")} checked={visibleSelected.length > 0 && !everythingSelected ? "indeterminate" : everythingSelected} onCheckedChange={(checked) => setSelected(checked === true ? list.map((thread) => thread.id) : [])} />
                      </TableHead>
                    )}
                    <TableHead className="text-start">{t("Conversation")}</TableHead>
                    {writable && <TableHead className="w-11 pe-2"><span className="sr-only">{t("Star")}</span></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.map((thread) => {
                    const last = thread.messages.at(-1)
                    const sender = who(counterpart(thread, email) ?? last?.from)
                    const checked = visibleSelected.includes(thread.id)
                    const tags = state.mailLabels.filter((row) => thread.labelIds.includes(row.id))
                    return (
                      <TableRow key={thread.id} selected={checked || thread.id === id} className="focus-within:bg-accent/60">
                        {writable && (
                          <TableCell className="w-10! ps-3! pe-0!">
                            <Checkbox aria-label={`${t("Select conversation")}: ${thread.subject || t("Untitled draft")}`} checked={checked} onCheckedChange={(next) => toggle(thread.id, next === true)} />
                          </TableCell>
                        )}
                        <TableCell className="p-0!">
                          <Item
                            size="sm" aria-current={thread.id === id ? "page" : undefined}
                            className="min-w-0 gap-2.5 rounded-none px-2.5 py-2.5 outline-offset-[-2px] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                            render={<a {...linkProps(router, mailPath(folder, label?.id, thread.id))} />}
                          >
                            {!active && <span className="shrink-0 max-sm:hidden"><PersonAvatar person={sender} size="md" /></span>}
                            <span className={cn(
                              "grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5",
                              !active && "xl:grid-cols-[minmax(0,0.7fr)_minmax(0,2fr)_auto] xl:items-center xl:gap-x-4",
                            )}>
                              <span className="flex min-w-0 items-center gap-1.5">
                                {thread.unread && <>
                                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--chart-1)]" />
                                  <span className="sr-only">{t("Unread")}</span>
                                </>}
                                <bdi className={cn("min-w-0 truncate text-[13px]", thread.unread ? "font-semibold" : "font-medium")}>{sender.name}</bdi>
                              </span>
                              <span className={cn("col-start-2 row-start-1 flex shrink-0 items-center gap-1.5", !active && "xl:col-start-3 xl:w-[4.25rem] xl:justify-end")}>
                                {last?.attachments.length ? <Paperclip {...icon} size={13} className="text-muted-foreground" /> : null}
                                <time dateTime={thread.updatedAt} className="text-[11px] text-muted-foreground"><bdi>{date.format(new Date(thread.updatedAt))}</bdi></time>
                              </span>
                              <span className={cn("col-span-2 flex min-w-0 flex-col gap-0.5", !active && "xl:col-span-1 xl:col-start-2 xl:row-start-1")}>
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <bdi className={cn("min-w-0 truncate text-[13px]", thread.unread && "font-semibold")}>{thread.subject || t("Untitled draft")}</bdi>
                                  {!active && tags.slice(0, 1).map((row) => <span key={row.id} className="max-w-28 max-sm:hidden"><MailLabelBadge label={row} /></span>)}
                                </span>
                                <bdi className="truncate text-[12px] text-muted-foreground">{last && mailText(last.body)}</bdi>
                              </span>
                            </span>
                          </Item>
                        </TableCell>
                        {writable && (
                          <TableCell className="pe-2 ps-0">
                            <StarMail thread={thread} />
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            ) : (
              <Empty className="min-h-64">
                <EmptyHeader>
                  <EmptyMedia variant="icon"><MailOpen {...icon} /></EmptyMedia>
                  <EmptyTitle>{t(query ? "No matching conversations" : "No conversations here yet")}</EmptyTitle>
                  {query && <EmptyDescription>{t("Try another name, subject, or word from a message.")}</EmptyDescription>}
                </EmptyHeader>
              </Empty>
            )}
          </div>
        </section>

        {active && <MailThreadView key={active.id} thread={active} onCompose={setCompose} onMove={move} onDelete={setRemoving} />}
      </div>

      {compose && (
        <MailCompose initial={compose} onClose={() => setCompose(null)} onSave={(id, nextFolder) => {
          setCompose(null)
          router.navigate(nextFolder ? mailPath(nextFolder, undefined, id) : mailPath(folder, label?.id, id))
        }} />
      )}
      {removing && (
        <AlertDialog open onOpenChange={(open) => { if (!open) setRemoving(null) }}>
          <AlertDialogBackdrop />
          <AlertDialogContent>
            <AlertDialogTitle>{t(removing.permanent ? "Delete permanently" : "Move to trash")}</AlertDialogTitle>
            <AlertDialogDescription>{t(removing.permanent ? "Permanently delete the selected conversations?" : "You can restore these conversations from Trash.")}</AlertDialogDescription>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
              <AlertDialogClose variant="destructive" data-agent-confirm={removing.permanent ? "Permanently deletes the selected conversations" : "Moves the selected conversations to Trash"} onClick={remove}>
                {t(removing.permanent ? "Delete permanently" : "Move to trash")}
              </AlertDialogClose>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}

type MailOperations = {
  onMove: (ids: string[], target: Exclude<MailFolderId, "starred">) => void
  onDelete: (request: { ids: string[]; permanent: boolean }) => void
}

function MailActions({ ids, folder, onMove, onDelete, bulk }: MailOperations & { ids: string[]; folder: MailFolderId; bulk?: boolean }) {
  const { state, actions } = useStore()
  const t = useT()
  const language = useLanguage()
  const read = ids.some((id) => state.mailThreads.find((thread) => thread.id === id)?.unread)
  return (
    <Menu>
      <MenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("Conversation actions")} />}><Ellipsis {...icon} /></MenuTrigger>
      <MenuContent align="end" className="max-h-[min(65svh,28rem)] w-52 overflow-y-auto">
        <MenuItem onClick={() => actions.markMailRead(ids, read)}><MailOpen {...icon} />{t(read ? "Mark as read" : "Mark as unread")}</MenuItem>
        {!bulk && folder !== "archive" && folder !== "trash" && folder !== "drafts" && <MenuItem data-agent-confirm="Archives the conversation" onClick={() => onMove(ids, "archive")}><Archive {...icon} />{t("Archive")}</MenuItem>}
        {folder !== "inbox" && folder !== "drafts" && <MenuItem data-agent-confirm="Moves mail to the Inbox" onClick={() => onMove(ids, "inbox")}><Inbox {...icon} />{t("Move to inbox")}</MenuItem>}
        {folder !== "spam" && folder !== "trash" && folder !== "drafts" && <MenuItem data-agent-confirm="Moves mail to Spam" onClick={() => onMove(ids, "spam")}><Flag {...icon} />{t("Move to spam")}</MenuItem>}
        {state.mailLabels.length > 0 && (
          <>
            <MenuSeparator />
            <MenuGroup>
              <MenuGroupLabel>{t("Add label")}</MenuGroupLabel>
              {state.mailLabels.map((row) => (
                <MenuItem key={row.id} value={`add-${row.id}`} data-agent-confirm={`Adds the ${row.name} label to selected mail`} onClick={() => actions.labelMail(ids, [row.id], "add")}>
                  <Tag {...icon} className="text-muted-foreground" />{translate(language, row.name)}
                </MenuItem>
              ))}
            </MenuGroup>
            {state.mailLabels.some((row) => state.mailThreads.some((thread) => ids.includes(thread.id) && thread.labelIds.includes(row.id))) && (
              <MenuGroup>
                <MenuGroupLabel>{t("Remove label")}</MenuGroupLabel>
                {state.mailLabels.filter((row) => state.mailThreads.some((thread) => ids.includes(thread.id) && thread.labelIds.includes(row.id))).map((row) => (
                  <MenuItem key={row.id} value={`remove-${row.id}`} data-agent-confirm={`Removes the ${row.name} label from selected mail`} onClick={() => actions.labelMail(ids, [row.id], "remove")}>
                    <Tag {...icon} className="text-muted-foreground" />{translate(language, row.name)}
                  </MenuItem>
                ))}
              </MenuGroup>
            )}
          </>
        )}
        <MenuSeparator />
        <MenuItem className="text-destructive" onClick={() => onDelete({ ids, permanent: folder === "trash" })}>
          <Trash2 {...icon} />{t(folder === "trash" ? "Delete permanently" : "Move to trash")}
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

function StarMail({ thread }: { thread: MailThread }) {
  const t = useT()
  const { actions } = useStore()
  return (
    <Button size="icon" variant="ghost" className="shadow-none!" aria-label={`${t(thread.starred ? "Unstar" : "Star")}: ${thread.subject || t("Untitled draft")}`} aria-pressed={thread.starred} onClick={() => actions.starMail(thread.id, !thread.starred)}>
      <Star {...icon} className={thread.starred ? "fill-amber-500 text-amber-600 dark:text-amber-400" : "text-muted-foreground"} />
    </Button>
  )
}

function MailThreadView({ thread, onCompose, onMove, onDelete }: MailOperations & { thread: MailThread; onCompose: (value: ComposeMail) => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const language = useLanguage()
  const who = useMailPeople()
  const email = me(state)?.email
  const writable = can(state, "mail:write")
  const date = new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })
  const shortDate = new Intl.DateTimeFormat(localeForLanguage(language), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })
  const last = thread.messages.at(-1)
  const tags = state.mailLabels.filter((row) => thread.labelIds.includes(row.id))

  function reply(message: MailMessage) {
    const to = message.from === email ? [...message.to, ...message.cc] : [message.from]
    onCompose({ mode: "Reply", threadId: thread.id, to, subject: thread.subject })
  }

  function forward(message: MailMessage) {
    const heading = escapeMailText(`${t("From")} ${message.from} · ${date.format(new Date(message.at))}`)
    onCompose({
      mode: "Forward", subject: /^fwd:/i.test(thread.subject) ? thread.subject : `Fwd: ${thread.subject}`,
      body: `<p></p><blockquote><p><strong>${t("Forwarded message")}</strong><br>${heading}</p>${message.body}</blockquote>`,
      attachments: message.attachments,
    })
  }

  return (
    <section aria-label={t("Mail thread")} className="flex max-h-[calc(100svh-10rem)] min-h-[30rem] min-w-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((row) => <MailLabelBadge key={row.id} label={row} />)}
          {!tags.length && <span className="text-xs text-muted-foreground">{t(folderNames[mailboxFolder(thread, email)])}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          {writable && <StarMail thread={thread} />}
          <Button size="icon" variant="ghost" aria-label={t(thread.unread ? "Mark as read" : "Mark as unread")} aria-pressed={thread.unread} onClick={() => actions.markMailRead(thread.id, thread.unread)}>
            <MailOpen {...icon} />
          </Button>
          {writable && <MailActions ids={[thread.id]} folder={mailboxFolder(thread, email)} onMove={onMove} onDelete={onDelete} />}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {thread.messages.map((message) => (
          <article key={message.id} className="flex min-w-0 flex-col gap-3 border-b border-border p-4 sm:px-5">
            <header className="flex min-w-0 items-start gap-2.5">
              <PersonAvatar person={who(message.from)} size="md" />
              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="truncate text-[13px] font-semibold"><bdi>{who(message.from).name}</bdi></h2>
                <p className="truncate text-xs text-muted-foreground">
                  {t("To")} <bdi>{message.to.join(", ") || message.cc.join(", ")}</bdi>
                </p>
                {message.to.length > 0 && message.cc.length > 0 && <p className="truncate text-xs text-muted-foreground">{t("Cc")} <bdi>{message.cc.join(", ")}</bdi></p>}
                {message.from === email && message.bcc.length > 0 && <p className="truncate text-xs text-muted-foreground">{t("Bcc")} <bdi>{message.bcc.join(", ")}</bdi></p>}
              </div>
              <time dateTime={message.at} className="max-w-[38%] text-end text-[11px] text-muted-foreground">
                <bdi className="sm:hidden">{shortDate.format(new Date(message.at))}</bdi>
                <bdi className="max-sm:hidden">{date.format(new Date(message.at))}</bdi>
              </time>
            </header>
            <RichTextEditor
              labels={frontdeskEditorLabels(language)}
              readOnly dir="auto" label={t("Message")} format="html" value={message.body} layout="composer"
              starterKit={{ heading: false }}
              className="border-0! [--rich-text-editor-body-size:0.875rem] [--rich-text-editor-surface:transparent]"
            >
              <RichTextEditorViewport className="p-0! wrap-anywhere">
                {({ ready }) => !ready && <p>{mailText(message.body)}</p>}
              </RichTextEditorViewport>
            </RichTextEditor>
            <AttachmentLinks files={message.attachments} />
          </article>
        ))}
        {writable && last && (
          <div className="flex flex-wrap items-center gap-2 p-4 sm:px-5">
            {thread.folder === "drafts" ? (
              <Button onClick={() => onCompose({ mode: "Edit draft", threadId: thread.id, subject: thread.subject, ...last })}><PenLine {...icon} />{t("Edit draft")}</Button>
            ) : (
              <>
                <Button onClick={() => reply(last)}><Reply {...icon} className="rtl:-scale-x-100" />{t("Reply")}</Button>
                <Button onClick={() => forward(last)}><Send {...icon} className="rtl:-scale-x-100" />{t("Forward")}</Button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export const mailRoutes: RouteDef[] = [
  { pattern: "/mail", title: "Mail", permission: "mail:read", render: () => <MailPage /> },
  {
    pattern: "/mail/:id", title: "Mail thread", permission: "mail:read",
    crumbs: () => [{ label: "Mail", to: "/mail" }, { label: "Mail thread" }],
    render: ({ params }) => <MailPage id={params.id} />,
  },
]
