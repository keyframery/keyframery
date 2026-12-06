"use client"

import * as React from "react"
import { Archive, AudioLines, FileText, FolderClosed, FolderPlus, ImageIcon, LayoutGrid, List, Search, Upload, Video } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/ui/progress"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import type { Folder, WorkspaceFile } from "./data"
import { ErrorPage } from "./errors"
import { FileDialogs, FileMenu, FilePreview, NewFolderDialog, UploadDialog, type FileOperation } from "./files-actions"
import { useFileSize, useFilesText, type FilesMessage } from "./files-strings"
import { useLanguage, useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, storageQuota, storageUsed, storedItems, useStore } from "./store"

const folderPath = (id: string) => `/files/folders/${encodeURIComponent(id)}`
const filePath = (id: string) => `/files/${encodeURIComponent(id)}`

function mimeInfo(type: string) {
  if (type.startsWith("image/")) return { Glyph: ImageIcon, label: "Image", color: "var(--chart-4)" } as const
  if (type.startsWith("video/")) return { Glyph: Video, label: "Video", color: "var(--chart-3)" } as const
  if (type.startsWith("audio/")) return { Glyph: AudioLines, label: "Audio", color: "var(--chart-2)" } as const
  if (type.includes("zip")) return { Glyph: Archive, label: "Archive", color: "var(--chart-5)" } as const
  return { Glyph: FileText, label: "Document", color: "var(--chart-1)" } as const
}

function FileMark({ file }: { file?: WorkspaceFile }) {
  const { Glyph, color } = file ? mimeInfo(file.type) : { Glyph: FolderClosed, color: "var(--chart-4)" }
  return <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--file-color)_12%,transparent)] text-[color:var(--file-color)]" style={{ "--file-color": color } as React.CSSProperties}><Glyph {...icon} /></span>
}

function useFileDate() {
  const lang = useLanguage()
  const format = new Intl.DateTimeFormat(lang, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
  return (value: string) => format.format(new Date(value))
}

function StorageBreakdown({ items }: { items: { type: string; size: number }[] }) {
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const groups = new Map<string, { label: FilesMessage; color: string; size: number; count: number }>()
  for (const file of items) {
    const { label, color } = mimeInfo(file.type)
    const group = groups.get(label) ?? { label, color, size: 0, count: 0 }
    group.size += file.size
    group.count += 1
    groups.set(label, group)
  }
  const rows = [...groups.values()].sort((a, b) => b.size - a.size)
  const total = rows.reduce((sum, row) => sum + row.size, 0) || 1
  if (!rows.length) return null
  return (
    <div className="mt-4 border-t border-border pt-3.5 max-lg:hidden">
      <div aria-hidden className="mb-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
        {rows.map((row) => <span key={row.label} className="h-full" style={{ width: `${row.size / total * 100}%`, background: row.color }} />)}
      </div>
      <ul className="grid gap-2 text-xs">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-2">
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: row.color }} />
            <span className="min-w-0 flex-1 truncate">{f(row.label)}</span>
            <bdi className="text-muted-foreground tabular-nums">{formatFileSize(row.size)}</bdi>
          </li>
        ))}
      </ul>
    </div>
  )
}

type FileRow = { kind: "folder"; item: Folder } | { kind: "file"; item: WorkspaceFile }
type SelectedFile = { id: string; operation: FileOperation }

function FileBrowser({ folderId }: { folderId?: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const display = router.query.get("view") === "grid" ? "grid" : "list"
  const writable = can(state, "files:write")
  const folder = state.folders.find(({ id }) => id === folderId)
  const [search, setSearch] = React.useState("")
  const [dialog, setDialog] = React.useState<"folder" | "upload" | null>(null)
  const [selected, setSelected] = React.useState<SelectedFile | null>(null)
  if (folderId && !folder) return <ErrorPage code="404" />

  const query = search.trim().toLocaleLowerCase()
  const matches = (name: string) => name.toLocaleLowerCase().includes(query)
  const folders = state.folders.filter((item) => item.parentId === folderId && matches(item.name))
  const files = state.files.filter((item) => (!folderId || item.folderId === folderId) && matches(item.name))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const rows: FileRow[] = [
    ...folders.map((item) => ({ kind: "folder" as const, item })),
    ...files.map((item) => ({ kind: "file" as const, item })),
  ]
  const selectedFile = selected && state.files.find(({ id }) => id === selected.id)
  const used = storageUsed(state)
  const quota = storageQuota(state)
  const formatUsage = (amount: number) => formatFileSize(amount)
  const withView = (path: string) => display === "grid" ? `${path}?view=grid` : path
  const rowPath = (row: FileRow) => withView(row.kind === "folder" ? folderPath(row.item.id) : filePath(row.item.id))
  const manage = (id: string, operation: FileOperation) => setSelected({ id, operation })

  return (
    <div className={pageStack}>
      <PageHeader
        title={folder ? <bdi className="break-all">{folder.name}</bdi> : t("Files")}
        description={!folder && f("Browse, organize and share workspace files.")}
        back={folder ? { to: withView(folder.parentId ? folderPath(folder.parentId) : "/files"), label: t("Go back") } : undefined}
        actions={writable && <>
          <Button onClick={() => setDialog("folder")}><FolderPlus {...icon} />{f("New folder")}</Button>
          <Button variant="primary" onClick={() => setDialog("upload")}><Upload {...icon} />{f("Upload files")}</Button>
        </>}
      />
      <div className="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-0 flex-1 sm:max-w-72">
              <Search {...icon} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" aria-label={f("Search files and folders")} placeholder={f("Search files and folders")} className="w-full ps-8" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
            </div>
            <SegmentedControl aria-label={f("File view")} value={display} onValueChange={(value) => router.setQuery({ view: value === "grid" ? "grid" : null })}>
              <SegmentedControlItem aria-label={f("List")} value="list"><List {...icon} /></SegmentedControlItem>
              <SegmentedControlItem aria-label={f("Grid")} value="grid"><LayoutGrid {...icon} /></SegmentedControlItem>
            </SegmentedControl>
          </div>
          {!rows.length ? (
            <Card>
              <Empty className="min-h-52"><EmptyHeader><EmptyMedia variant="icon"><FolderClosed {...icon} /></EmptyMedia>
                <EmptyTitle>{query ? f("No matching files or folders") : f("This folder is empty")}</EmptyTitle>
              </EmptyHeader></Empty>
            </Card>
          ) : display === "list" ? (
            <FileTable rows={rows} label={folder?.name ?? f("All files")} rowPath={rowPath} writable={writable} onManage={manage} showLocation={!folder} />
          ) : (
            <ul className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-3">
              {rows.map((row) => <li key={row.item.id} className="min-w-0">
                <Card className="relative h-full gap-2 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <FileMark file={row.kind === "file" ? row.item : undefined} />
                    {writable && row.kind === "file" && <div className="relative z-[1]"><FileMenu file={row.item} onAction={(operation) => manage(row.item.id, operation)} /></div>}
                  </div>
                  <Button variant="ghost" render={<a {...linkProps(router, rowPath(row))} />} className="h-auto min-w-0 justify-start rounded-sm bg-none! p-0 text-start shadow-none! [&_[data-slot=button-label]]:min-w-0 after:absolute after:inset-0">
                    <bdi className="min-w-0 truncate">{row.item.name}</bdi>
                  </Button>
                  <span className="text-xs text-muted-foreground">{row.kind === "file" ? <bdi>{formatFileSize(row.item.size)}</bdi> : t("Folder")}</span>
                </Card>
              </li>)}
            </ul>
          )}
        </div>
        <Card render={<aside />} className="gap-3 max-lg:row-start-1">
          <CardContent>
            <Progress value={Math.min(used, quota)} max={quota} className="[--progress-fill:var(--chart-1)]">
              <ProgressLabel>{f("Storage")}</ProgressLabel>
              <ProgressValue><bdi>{used > 0 && used < quota / 100 ? "<1" : Math.floor(used / quota * 100)}%</bdi></ProgressValue>
              <ProgressTrack><ProgressIndicator /></ProgressTrack>
            </Progress>
            <p className="mt-2.5 text-xs text-muted-foreground">{f("{used} of {total} used").split(/(\{used\}|\{total\})/).map((part, index) =>
              part === "{used}" || part === "{total}" ? <bdi key={index}>{formatUsage(part === "{used}" ? used : quota)}</bdi> : part
            )}</p>
            <StorageBreakdown items={storedItems(state)} />
          </CardContent>
        </Card>
      </div>
      {writable && dialog === "folder" && <NewFolderDialog parent={folder} onClose={() => setDialog(null)} />}
      {writable && dialog === "upload" && <UploadDialog folder={folder} available={quota - used} onClose={() => setDialog(null)} />}
      {writable && selected && selectedFile && <FileDialogs key={selectedFile.id} file={selectedFile} operation={selected.operation} onClose={() => setSelected(null)} />}
    </div>
  )
}

function FileTable({ rows, label, rowPath, writable, onManage, showLocation }: {
  rows: FileRow[]; label: string; rowPath: (row: FileRow) => string; writable: boolean; onManage: (id: string, operation: FileOperation) => void; showLocation: boolean
}) {
  const { state } = useStore()
  const t = useT()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const date = useFileDate()
  return (
    <Card className="gap-0 p-0">
      <Table aria-label={label} className="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)]">
        <TableHeader><TableRow>
          <TableHead className="ps-3 text-start sm:ps-4">{f("File name")}</TableHead>
          {showLocation && <TableHead className="hidden w-40 text-start xl:table-cell">{f("Location")}</TableHead>}
          <TableHead className="hidden w-28 text-start sm:table-cell">{f("Type")}</TableHead>
          <TableHead className="hidden w-28 text-start md:table-cell">{f("Modified")}</TableHead>
          <TableHead className="w-[4.5rem] text-end sm:w-24">{f("Size")}</TableHead>
          {writable && <TableHead className="w-10"><span className="sr-only">{f("File actions")}</span></TableHead>}
        </TableRow></TableHeader>
        <TableBody>
          {rows.map((row) => {
            const { item } = row
            const file = row.kind === "file" ? row.item : undefined
            return <TableRow key={item.id}>
              <TableCell className="ps-3 sm:ps-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileMark file={file} />
                  <InlineLink to={rowPath(row)} className="min-w-0 max-w-full [&_[data-slot=button-label]]:min-w-0" label={item.name}><bdi className="min-w-0 truncate">{item.name}</bdi></InlineLink>
                </div>
              </TableCell>
              {showLocation && <TableCell className="hidden xl:table-cell">{(() => {
                const parent = state.folders.find(({ id }) => id === (file ? file.folderId : row.kind === "folder" ? row.item.parentId : undefined))
                return parent ? <InlineLink to={folderPath(parent.id)} className="max-w-full truncate text-[13px] font-normal text-muted-foreground"><bdi className="truncate">{parent.name}</bdi></InlineLink>
                  : <span className="text-[13px] text-muted-foreground">{file ? f("Workspace files") : "—"}</span>
              })()}</TableCell>}
              <TableCell className="hidden text-muted-foreground sm:table-cell">{file ? f(mimeInfo(file.type).label) : t("Folder")}</TableCell>
              <TableCell className="hidden text-xs text-muted-foreground md:table-cell"><bdi>{date(file?.updatedAt ?? item.createdAt)}</bdi></TableCell>
              <TableCell className="text-end text-xs text-muted-foreground"><bdi>{file ? formatFileSize(file.size) : "—"}</bdi></TableCell>
              {writable && <TableCell className="px-1 text-end">{file && <FileMenu file={file} onAction={(operation) => onManage(file.id, operation)} />}</TableCell>}
            </TableRow>
          })}
        </TableBody>
      </Table>
    </Card>
  )
}

function FilePage({ id }: { id: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const date = useFileDate()
  const [operation, setOperation] = React.useState<FileOperation | null>(null)
  const file = state.files.find((item) => item.id === id)
  if (!file) return <ErrorPage code="404" />
  const folder = state.folders.find(({ id }) => id === file.folderId)
  const owner = state.team.find(({ id }) => id === file.ownerId)
  const writable = can(state, "files:write")
  const to = (folder ? folderPath(folder.id) : "/files") + (router.query.get("view") === "grid" ? "?view=grid" : "")
  return (
    <div className={pageStack}>
      <PageHeader title={<bdi className="break-all">{file.name}</bdi>} back={{ to, label: t("Go back") }}
        lead={<FileMark file={file} />}
        description={<><bdi>{formatFileSize(file.size)}</bdi> · {f(mimeInfo(file.type).label)}</>}
        actions={<>
          {writable && <Button onClick={() => setOperation("share")}>{f("Share")}</Button>}
          {writable && <FileMenu file={file} includeShare={false} onAction={setOperation} />}
        </>}
      />
      <div className="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_16rem]">
        <FilePreview key={file.id} file={file} />
        <Card render={<aside />}>
          <CardHeader><CardTitle render={<h2 />}>{f("Details")}</CardTitle></CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-[13px]">
              <div><dt className="text-xs text-muted-foreground">{f("Owner")}</dt><dd className="mt-1 flex items-center gap-2"><PersonAvatar person={owner} />{owner?.name ?? "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{t("Folder")}</dt><dd>{folder ? <InlineLink to={to}>{folder.name}</InlineLink> : f("Workspace files")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{f("Modified")}</dt><dd><bdi>{date(file.updatedAt)}</bdi></dd></div>
              <div><dt className="text-xs text-muted-foreground">{f("Shared with")}</dt><dd>{file.sharedWith.length ? file.sharedWith.map((share) => state.team.find(({ id }) => id === share.memberId)?.name).filter(Boolean).join(", ") : f("No shares")}</dd></div>
            </dl>
          </CardContent>
        </Card>
      </div>
      {writable && operation && <FileDialogs file={file} operation={operation} onClose={() => setOperation(null)} onDelete={() => router.navigate(to)} />}
    </div>
  )
}

export const filesRoutes: RouteDef[] = [
  { pattern: "/files", title: "Files", permission: "files:read", render: () => <FileBrowser key="workspace" /> },
  { pattern: "/files/folders/:id", title: "Folder", permission: "files:read", crumbs: () => [{ label: "Files", to: "/files" }, { label: "Folder" }], render: ({ params }) => <FileBrowser key={params.id} folderId={params.id} /> },
  { pattern: "/files/:id", title: "File", permission: "files:read", crumbs: () => [{ label: "Files", to: "/files" }, { label: "File" }], render: ({ params }) => <FilePage key={params.id} id={params.id} /> },
]
