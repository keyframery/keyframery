"use client"

import * as React from "react"
import { Download, Ellipsis, FileText, FolderInput, Pencil, Share2, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "@/components/ui/file-input"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/ui/progress"

import { iso, NOW, type FileShare, type Folder, type WorkspaceFile } from "./data"
import { useFileSize, useFilesText } from "./files-strings"
import { localeForLanguage } from "./format"
import { useT } from "./i18n"
import { Choice, icon, LabelledField, PersonAvatar } from "./kit"
import { RemovalDialog } from "./settings-kit"
import { FILE_SIZE_LIMIT, localUrl, me, useStore } from "./store"

export type FileOperation = "rename" | "move" | "share" | "delete"

export function FileMenu({ file, onAction, includeShare = true }: {
  file: WorkspaceFile; onAction: (operation: FileOperation) => void; includeShare?: boolean
}) {
  const f = useFilesText()
  return (
    <Menu>
      <MenuTrigger aria-label={`${f("File actions")} · ${file.name}`} render={<Button variant="ghost" size="icon-sm" />}>
        <Ellipsis {...icon} />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem onClick={() => onAction("rename")}><Pencil {...icon} />{f("Rename")}</MenuItem>
        <MenuItem onClick={() => onAction("move")}><FolderInput {...icon} />{f("Move")}</MenuItem>
        {includeShare && <MenuItem onClick={() => onAction("share")}><Share2 {...icon} />{f("Share")}</MenuItem>}
        <MenuItem className="text-destructive" onClick={() => onAction("delete")}><Trash2 {...icon} />{f("Delete")}</MenuItem>
      </MenuContent>
    </Menu>
  )
}

function FileForm({ title, description, verb, onClose, onSave, children, disabled, pending, confirm }: {
  title: string; description: string; verb: string; onClose: () => void; onSave: () => void;
  children: React.ReactNode; disabled?: boolean; pending?: boolean; confirm?: string
}) {
  const t = useT()
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose() }}>
      <DialogBackdrop />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription className="wrap-break-word">{description}</DialogDescription></DialogHeader>
        <form onSubmit={(event) => { event.preventDefault(); if (!disabled && !pending) onSave() }} className="grid min-w-0 gap-4">
          {children}
          <DialogFooter>
            <DialogClose disabled={pending}>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" disabled={disabled || pending} data-agent-confirm={confirm}>{verb}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NewFolderDialog({ parent, onClose }: { parent?: Folder; onClose: () => void }) {
  const { state, actions } = useStore()
  const f = useFilesText()
  const [name, setName] = React.useState("")
  const member = me(state)
  return (
    <FileForm title={f("New folder")} description={parent?.name ?? f("Workspace files")} verb={f("Create folder")}
      disabled={!member || !name.trim()} onClose={onClose} onSave={() => {
        if (!member) return
        actions.createFolder({ name: name.trim(), parentId: parent?.id, projectId: parent?.projectId, ownerId: member.id, createdAt: iso(Math.max(NOW, Date.now())) })
        onClose()
      }}>
      <LabelledField label={f("Folder name")}><Input value={name} maxLength={120} onChange={(event) => setName(event.currentTarget.value)} /></LabelledField>
    </FileForm>
  )
}

export function UploadDialog({ folder, available, onClose }: { folder?: Folder; available: number; onClose: () => void }) {
  const { actions } = useStore()
  const t = useT()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const [files, setFiles] = React.useState<File[]>([])
  const [error, setError] = React.useState("")
  const [progress, setProgress] = React.useState<number | null>(null)
  const open = React.useRef(true)
  React.useEffect(() => () => { open.current = false }, [])

  const totalBytes = files.reduce((total, file) => total + file.size, 0)
  const tooLarge = totalBytes > Math.max(available, 0)
  const pending = progress !== null
  /* One store write per file. The bytes stay in the browser as an object URL; a real backend would
     stream each file here and report its own progress. */
  const upload = async () => {
    if (pending || tooLarge) return
    setError("")
    setProgress(0)
    let uploaded = 0
    try {
      for (const file of files) {
        if (!open.current) return
        const url = URL.createObjectURL(file)
        try {
          actions.uploadFile({ name: file.name, type: file.type, size: file.size, folderId: folder?.id, url })
        } catch (error) {
          URL.revokeObjectURL(url)
          throw error
        }
        uploaded += file.size
        setFiles((current) => current.filter((candidate) => candidate !== file))
        setProgress(totalBytes ? uploaded / totalBytes * 100 : 100)
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      onClose()
    } catch (error) {
      if (!open.current) return
      const message = error instanceof Error ? error.message : ""
      setError(message === "There is not enough workspace storage for this upload." ? f(message) : f("Could not read the file. Try again."))
    } finally {
      if (open.current) setProgress(null)
    }
  }

  return (
    <FileForm title={f("Upload files")} description={folder?.name ?? f("Workspace files")} verb={f("Upload")} disabled={!files.length || tooLarge} pending={pending} onClose={onClose} onSave={() => void upload()}>
      <FileInput multiple name="workspace-files" maxSize={FILE_SIZE_LIMIT} value={files} disabled={pending}
        onValueChange={(next) => { setFiles(next); setError("") }}
        onReject={() => setError(f("Some files could not be added. Choose files up to 25 MB each."))}>
        <FileInputDropzone>
          <FileInputDropzoneIcon />
          <p className="font-medium">{f("Drop files here")}</p>
          <p className="mb-2 text-xs text-muted-foreground">{f("Up to 25 MB per file.")}</p>
          <FileInputTrigger>{t("Browse files")}</FileInputTrigger>
        </FileInputDropzone>
        <FileInputList aria-label={f("Selected files")} className="max-h-40 overflow-auto">
          <FileInputItem>{({ file }) => (
            <>
              <bdi className="min-w-0 flex-1 truncate font-medium">{file.name}</bdi>
              <bdi className="text-xs text-muted-foreground">{formatFileSize(file.size)}</bdi>
              <FileInputItemRemove aria-label={t("Remove file")} />
            </>
          )}</FileInputItem>
        </FileInputList>
      </FileInput>
      {pending && <Progress value={progress} locale={localeForLanguage(t.language)} className="[--progress-fill:var(--chart-1)]">
        <ProgressLabel>{f("Uploading")}</ProgressLabel><ProgressValue /><ProgressTrack><ProgressIndicator /></ProgressTrack>
      </Progress>}
      {(tooLarge || error) && <p role="alert" className="text-sm text-destructive">{tooLarge ? f("There is not enough workspace storage for this upload.") : error}</p>}
    </FileForm>
  )
}

export function FileDialogs({ file, operation, onClose, onDelete }: {
  file: WorkspaceFile; operation: FileOperation; onClose: () => void; onDelete?: () => void
}) {
  const { state, actions } = useStore()
  const t = useT()
  const f = useFilesText()
  const root = "workspace"
  const [name, setName] = React.useState(file.name)
  const [destination, setDestination] = React.useState(file.folderId ?? root)
  if (operation === "share") return <ShareDialog file={file} onClose={onClose} />
  if (operation === "delete") return <RemovalDialog onClose={onClose} removal={{
    title: f("Delete this file?"),
    description: `${file.name} · ${f("The file and its sharing settings will be removed.")}`,
    label: f("Delete file"),
    confirm: `Deletes ${file.name} from workspace storage`,
    run: () => { actions.deleteFile(file.id); onDelete?.() },
  }} />

  if (operation === "rename") return (
    <FileForm title={f("Rename file")} description={file.name} verb={t("Save")} onClose={onClose}
      disabled={!name.trim() || name.trim() === file.name} onSave={() => { actions.renameFile(file.id, name.trim()); onClose() }}>
      <LabelledField label={f("File name")}><Input value={name} maxLength={200} onChange={(event) => setName(event.currentTarget.value)} /></LabelledField>
    </FileForm>
  )

  const folderLabel = (folder: Folder) => {
    const label = [folder.name]
    const visited = new Set([folder.id])
    let parent = state.folders.find(({ id }) => id === folder.parentId)
    while (parent && !visited.has(parent.id)) {
      visited.add(parent.id)
      label.unshift(parent.name)
      const parentId = parent.parentId
      parent = state.folders.find(({ id }) => id === parentId)
    }
    return label.join(" / ")
  }

  return (
    <FileForm title={f("Move file")} description={file.name} verb={f("Move")} onClose={onClose}
      disabled={destination === (file.folderId ?? root)}
      onSave={() => { actions.moveFile(file.id, destination === root ? undefined : destination); onClose() }}>
      <LabelledField label={f("Destination")}>
        <Choice label={f("Destination")} value={destination} onChange={setDestination}
          options={[{ value: root, label: f("Workspace files") }, ...state.folders.map((folder) => ({ value: folder.id, label: folderLabel(folder) }))]} />
      </LabelledField>
    </FileForm>
  )
}

function ShareDialog({ file, onClose }: { file: WorkspaceFile; onClose: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const f = useFilesText()
  const [draft, setDraft] = React.useState(file.sharedWith)
  const [member, setMember] = React.useState<string | null>(null)
  const choices = state.team.filter(({ id, status }) => id !== file.ownerId && status === "active" && !draft.some(({ memberId }) => id === memberId))
  const dirty = draft.length !== file.sharedWith.length || draft.some((share) => !file.sharedWith.some((current) => current.memberId === share.memberId && current.access === share.access))
  return (
    <FileForm title={f("Share file")} description={f("Manage access for workspace members.")} verb={t("Save")} onClose={onClose}
      confirm={`Changes workspace member access to ${file.name}`} disabled={!dirty}
      onSave={() => { actions.shareFile(file.id, draft); onClose() }}>
      {choices.length > 0 && <div className="flex min-w-0 items-end gap-2">
        <LabelledField className="flex-1" label={f("Choose a member")}>
          <Choice label={f("Choose a member")} value={member} onChange={setMember} placeholder={f("Choose a member")}
            options={choices.map(({ id, name }) => ({ value: id, label: name }))} />
        </LabelledField>
        <Button type="button" disabled={!member} onClick={() => {
          if (!member) return
          setDraft([...draft, { memberId: member, access: "view" }])
          setMember(null)
        }}>{f("Add member")}</Button>
      </div>}
      {draft.length ? (
        <ul className="max-h-60 divide-y divide-border overflow-auto">
          {draft.map((share) => {
            const person = state.team.find(({ id }) => id === share.memberId)
            return <li key={share.memberId} className="flex min-w-0 items-center gap-2 py-2 text-[13px]">
              <PersonAvatar person={person} />
              <span className="min-w-0 flex-1 wrap-break-word">{person?.name ?? share.memberId}</span>
              <Choice label={`${f("Shared with")} ${person?.name ?? share.memberId}`} className="w-20 shrink-0" value={share.access}
                onChange={(access) => setDraft(draft.map((row) => row.memberId === share.memberId ? { ...row, access: access as FileShare["access"] } : row))}
                options={[{ value: "view", label: f("View") }, { value: "edit", label: f("Edit") }]} />
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`${f("Remove access")} ${person?.name ?? share.memberId}`}
                onClick={() => setDraft(draft.filter(({ memberId }) => memberId !== share.memberId))}><X {...icon} /></Button>
            </li>
          })}
        </ul>
      ) : <p className="text-[13px] text-muted-foreground">{f("No members have been added.")}</p>}
    </FileForm>
  )
}

const raster = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp"])
const text = new Set(["text/plain", "text/csv", "text/markdown", "application/json"])

export function FilePreview({ file }: { file: WorkspaceFile }) {
  const f = useFilesText()
  const t = useT()
  const url = localUrl(file.url)
  const [preview, setPreview] = React.useState<string | null>()
  const [failed, setFailed] = React.useState(false)
  const isText = text.has(file.type)
  React.useEffect(() => {
    if (!url || !isText) return
    const request = new AbortController()
    void fetch(url, { signal: request.signal }).then((response) => response.blob())
      .then((blob) => blob.slice(0, 64_000).text())
      .then((value) => { if (!request.signal.aborted) setPreview(value) }, () => { if (!request.signal.aborted) setPreview(null) })
    return () => request.abort()
  }, [url, isText])

  let content: React.ReactNode
  if (url && !failed && isText && preview !== null) {
    content = preview === undefined
      ? <p role="status" className="p-5 text-sm text-muted-foreground">{t("Reading file…")}</p>
      : <pre className="min-h-72 overflow-auto rounded-lg bg-muted/45 p-4 text-left font-mono text-[13px] leading-6 [tab-size:2]" dir="auto">{preview}</pre>
  } else if (url && !failed && raster.has(file.type)) {
    content = <img src={url} alt={file.name} width={960} height={540} className="max-h-[60svh] w-full rounded-lg bg-muted/45 object-contain" onError={() => setFailed(true)} />
  } else if (url && !failed && file.type.startsWith("video/")) {
    content = <video src={url} aria-label={file.name} controls preload="metadata" className="aspect-video w-full rounded-lg bg-muted/45 object-contain" onError={() => setFailed(true)} />
  } else if (url && !failed && file.type.startsWith("audio/")) {
    content = <audio src={url} aria-label={file.name} controls preload="metadata" className="w-full" onError={() => setFailed(true)} />
  } else {
    content = <Empty className="min-h-64"><EmptyHeader><EmptyMedia variant="icon"><FileText {...icon} /></EmptyMedia>
      <EmptyTitle>{f("Preview is unavailable for this file.")}</EmptyTitle>
      {!url && <EmptyDescription>{f("This sample file contains metadata only.")}</EmptyDescription>}
    </EmptyHeader></Empty>
  }

  return (
    <Card className="min-w-0 gap-3">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle render={<h2 />}>{f("Preview")}</CardTitle>
        {url && <Button size="sm" render={<a href={url} download={file.name} />}><Download {...icon} />{f("Download")}</Button>}
      </CardHeader>
      <CardContent className="min-w-0">{content}</CardContent>
    </Card>
  )
}
