"use client"

import { localeForLanguage } from "./format"

import { withSource } from "@ui-sdk/react/observe"
import { FileText, Pencil, Pin, Plus, Search } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { RichTextEditor } from "@/components/ui/rich-text-editor"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { iso, NOW, type Language, type Note } from "./data"
import { frontdeskEditorLabels } from "./editor-strings"
import { ErrorPage } from "./errors"
import { translate, useLanguage, useT } from "./i18n"
import { icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { mailText as plainText } from "./mail-data"
import { useRouter, type RouteDef } from "./router"
import { can, me, useStore } from "./store"

export const notesRoutes: RouteDef[] = [
  { pattern: "/notes", title: "Notes", permission: "notes:read", render: () => <NotesPage /> },
  {
    pattern: "/notes/:id", title: "Document", permission: "notes:read",
    crumbs: () => [{ label: "Notes", to: "/notes" }, { label: "Document" }],
    render: ({ params }) => <NotePage key={params.id} id={params.id} />,
  },
]

const notePath = (id: string) => `/notes/${encodeURIComponent(id)}`

const timestamp = (value: string, language: Language) =>
  new Intl.DateTimeFormat(localeForLanguage(language), { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(value))

function NotesPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = useT()
  const [search, setSearch] = React.useState("")
  const person = me(state)
  const writable = can(state, "notes:write")
  const query = search.trim().toLocaleLowerCase(language)
  const rows = state.notes
    .map((note) => {
      const text = plainText(note.body)
      const firstParagraph = note.body.match(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/i)?.[1] ?? ""
      return { note, text, preview: plainText(firstParagraph) || text, author: state.team.find((member) => member.id === note.authorId) }
    })
    .filter(({ note, text, author }) => [note.title, text, author?.name ?? "", ...note.tags].some((item) => item.toLocaleLowerCase(language).includes(query)))
    .sort((a, b) => Number(b.note.pinned) - Number(a.note.pinned) || b.note.updatedAt.localeCompare(a.note.updatedAt))

  function create(title: string) {
    if (!person) return
    const at = iso(Math.max(Date.now(), NOW))
    const note = actions.createNote({ title, body: "<p></p>", authorId: person.id, createdAt: at, updatedAt: at, pinned: false, tags: [] })
    router.navigate(notePath(note.id))
  }

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Notes")}
        description={t("Handoffs, checklists and working documents.")}
        actions={writable && <NoteTitleDialog onSave={create} />}
      />
      <Card className="min-w-0 gap-0 py-0">
        <div className="border-b border-border px-3 py-3 sm:px-4">
          <InputGroup className="sm:max-w-72">
            <InputGroupAddon><Search {...icon} /></InputGroupAddon>
            <InputGroupInput
              aria-label={t("Search notes")}
              placeholder={t("Search notes")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
        </div>
        {rows.length === 0 ? (
          <Empty className="min-h-52">
            <EmptyHeader>
              <EmptyMedia variant="icon"><FileText {...icon} /></EmptyMedia>
              <EmptyTitle>{query ? t("No notes found") : t("No notes yet")}</EmptyTitle>
              <EmptyDescription>{query ? t("Try a title, word or tag.") : t("New documents appear here.")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table aria-label={t("Notes")} className="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:.75rem] sm:[--table-padding:1rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Document")}</TableHead>
                <TableHead className="hidden w-[22%] text-start md:table-cell">{t("Author")}</TableHead>
                <TableHead className="hidden w-[16%] text-start lg:table-cell">{t("Tags")}</TableHead>
                <TableHead className="w-[7rem] text-end sm:w-36">{t("Updated")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ note, preview, author }) => (
                <TableRow key={note.id}>
                  <TableCell className="py-2">
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground" aria-hidden>
                        <FileText {...icon} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <InlineLink to={notePath(note.id)} className="block min-w-0 max-w-full">
                            <bdi className="block truncate">{note.title}</bdi>
                          </InlineLink>
                          {note.pinned && (
                            <span title={t("Pinned")} className="shrink-0 text-muted-foreground">
                              <Pin size={12} strokeWidth={1.75} aria-hidden />
                              <span className="sr-only">{t("Pinned")}</span>
                            </span>
                          )}
                        </div>
                        <p className="flex min-w-0 text-[12px] text-muted-foreground">
                          <bdi className="min-w-0 truncate">{preview || t("Empty document")}</bdi>
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {author && <span className="flex min-w-0 items-center gap-2"><PersonAvatar person={author} /><bdi className="truncate">{author.name}</bdi></span>}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">{note.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}</div>
                  </TableCell>
                  <TableCell className="text-end text-[12px] text-muted-foreground">
                    <time dateTime={note.updatedAt}>{timestamp(note.updatedAt, language)}</time>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}

function NotePage({ id }: { id: string }) {
  const { state, actions } = useStore()
  const language = useLanguage()
  const t = useT()
  const note = state.notes.find((row) => row.id === id)
  if (!note) return <ErrorPage code="404" />
  const author = state.team.find((member) => member.id === note.authorId)
  const writable = can(state, "notes:write")
  return (
    <div className={pageStack}>
      <PageHeader
        title={<bdi className="[overflow-wrap:anywhere]">{note.title}</bdi>}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {author && <><bdi>{author.name}</bdi><span aria-hidden>·</span></>}
            <span>{t("Updated")} <time dateTime={note.updatedAt}>{timestamp(note.updatedAt, language)}</time></span>
          </span>
        }
        back={{ to: "/notes", label: t("Back to notes") }}
        actions={writable && <NoteTitleDialog note={note} onSave={(title) => actions.updateNote(note.id, { title })} />}
      />
      <NoteEditor note={note} writable={writable} />
    </div>
  )
}

const headingLevels = [2, 3] as const
const autosaveDelay = 650

function NoteEditor({ note, writable }: { note: Note; writable: boolean }) {
  const { state, actions } = useStore()
  const { language, dir } = state.appearance
  const [draft, setDraft] = React.useState<string | null>(null)
  const [saveState, setSaveState] = React.useState<"saving" | "saved" | "error">("saved")
  const pending = React.useRef<string | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const id = note.id

  function save() {
    clearTimeout(timer.current)
    const body = pending.current
    if (body === null) return
    try {
      actions.updateNote(id, { body })
      pending.current = null
      setDraft(null)
      setSaveState("saved")
    } catch {
      setSaveState("error")
    }
  }

  React.useEffect(() => {
    // A route change or closing the tab can come before the debounce finishes: save what is pending.
    const flush = () => {
      clearTimeout(timer.current)
      const body = pending.current
      if (body === null) return true
      try {
        actions.updateNote(id, { body })
        pending.current = null
        return true
      } catch {
        return false // A removed document or a revoked permission cannot be saved.
      }
    }
    // The page can come back from the back/forward cache, so its footer has to say Saved.
    const hide = () => {
      if (pending.current === null) return
      if (!flush()) return setSaveState("error")
      setDraft(null)
      setSaveState("saved")
    }
    window.addEventListener("pagehide", hide)
    return () => {
      window.removeEventListener("pagehide", hide)
      flush()
    }
  }, [actions, id])

  return (
    <RichTextEditor
      className="[--rich-text-editor-body-size:.95rem] [--rich-text-editor-inset:clamp(1rem,6cqi,3rem)]
        [--rich-text-editor-min-height:18rem] [--rich-text-editor-surface:var(--card)]
        [&_.kf-editor-footer]:border-t [&_.kf-editor-footer]:border-border
        [&_.kf-editor-text_:is(p,h2,h3):not([dir])]:[unicode-bidi:plaintext]"
      format="html"
      layout="document"
      headingLevels={headingLevels}
      label={translate(language, "Note content")}
      placeholder={translate(language, "Start writing…")}
      locale={localeForLanguage(language)}
      dir={dir}
      labels={frontdeskEditorLabels(language, { emptyDocument: translate(language, "Start writing…") })}
      readOnly={!writable}
      value={draft ?? note.body}
      counts="words"
      saveState={writable ? saveState : "idle"}
      onRetrySave={save}
      onValueChange={(value, details) => {
        if (typeof value !== "string" || value === (draft ?? note.body)) return
        if (details.source === "agent") {
          // Keep the source on this store write so the workspace approval policy applies.
          try {
            withSource(details.source, () => actions.updateNote(id, { body: value }))
            clearTimeout(timer.current)
            pending.current = null
            setDraft(null)
            setSaveState("saved")
          } catch {
            details.cancel()
          }
          return
        }
        pending.current = value
        setDraft(value)
        setSaveState("saving")
        clearTimeout(timer.current)
        timer.current = setTimeout(save, autosaveDelay)
      }}
    />
  )
}

function NoteTitleDialog({ note, onSave }: { note?: Note; onSave: (title: string) => void }) {
  const t = useT()
  const [open, setOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [error, setError] = React.useState("")

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = title.trim()
    if (!next) {
      setError(t("Enter a title."))
      return
    }
    try {
      if (next !== note?.title) onSave(next)
      setOpen(false)
    } catch {
      setError(t("Couldn’t save the title. Try again."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      setOpen(next)
      if (next) {
        setTitle(note?.title ?? "")
        setError("")
      }
    }}>
      <DialogTrigger render={<Button variant={note ? "default" : "primary"} />}>
        {note ? <Pencil {...icon} /> : <Plus {...icon} />}
        {t(note ? "Rename" : "New note")}
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:420px]" initialFocus="input[name=note-title]">
        <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
          <DialogHeader className="pr-0">
            <DialogTitle>{t(note ? "Rename note" : "New note")}</DialogTitle>
          </DialogHeader>
          <LabelledField label={t("Title")} error={error}>
            <Input name="note-title" dir="auto" required maxLength={160} value={title} onChange={(event) => {
              setTitle(event.target.value)
              setError("")
            }} />
          </LabelledField>
          <DialogFooter className="mt-0">
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary">{t(note ? "Save title" : "Create note")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
