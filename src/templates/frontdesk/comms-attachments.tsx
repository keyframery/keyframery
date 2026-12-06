"use client"

import { Download, Paperclip } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { FileInput, FileInputDropzone, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "@/components/ui/file-input"

import type { Attachment } from "./data"
import { useFileSize } from "./files-strings"
import { useT } from "./i18n"
import { icon } from "./kit"

/** Files live in the demo store as data URLs (and Forward copies them), so each one stays small. */
export function AttachmentInput({ files, onChange, compact = false, maxFiles = 5 }: {
  files: File[]
  onChange: (files: File[]) => void
  compact?: boolean
  maxFiles?: number
}) {
  const t = useT()
  const formatFileSize = useFileSize()
  const [add, drop, remove, invalid] = [t("Add files"), t("Drop files here or browse"), t("Remove file"), t("Choose up to 5 files, 2 MB each.")]
  const [error, setError] = React.useState(false)
  return (
    <FileInput
      name="attachments"
      multiple
      value={files}
      maxFiles={maxFiles}
      maxSize={2 * 1024 * 1024}
      onValueChange={(next) => { onChange(next); setError(false) }}
      onReject={() => setError(true)}
      className="min-w-0 min-h-0 gap-2"
    >
      <FileInputDropzone className={compact ? "flex-row justify-start gap-2 px-2 py-1.5 [--file-input-radius:9px]" : "flex-row justify-between gap-2 px-3 py-2.5"}>
        <span className={compact ? "sr-only" : "text-xs text-muted-foreground"}>{drop}</span>
        <FileInputTrigger className="h-7 max-w-full"><Paperclip {...icon} />{add}</FileInputTrigger>
      </FileInputDropzone>
      {files.length > 0 && (
        <FileInputList aria-label={add} className="max-h-32 overflow-auto">
          <FileInputItem>{({ file }) => (
            <>
              <Paperclip {...icon} className="shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-xs" dir="auto">{file.name}</span>
              <bdi className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</bdi>
              <FileInputItemRemove aria-label={`${remove}: ${file.name}`} />
            </>
          )}</FileInputItem>
        </FileInputList>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{invalid}</p>}
    </FileInput>
  )
}

export function attachmentFromFile(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({
      id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size, url: String(reader.result),
    })
    reader.onerror = () => reject(reader.error)
    reader.onabort = () => reject(new Error("Attachment read cancelled."))
    reader.readAsDataURL(file)
  })
}

export function AttachmentLinks({ files }: { files: Attachment[] }) {
  const download = useT()("Download file")
  const formatFileSize = useFileSize()
  if (!files.length) return null
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map((file) => {
        const url = file.url && /^(data:|blob:)/i.test(file.url) ? file.url : undefined
        return (
          <li key={file.id} className="min-w-0 max-w-full">
            {url ? (
              <Button
                size="sm"
                className="max-w-full gap-2 px-2.5"
                aria-label={`${download}: ${file.name}`}
                render={<a href={url} download={file.name} />}
              >
                <Download {...icon} /><span className="truncate" dir="auto">{file.name}</span><bdi className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</bdi>
              </Button>
            ) : (
              <span className="inline-flex max-w-full items-center gap-2 text-xs text-muted-foreground">
                <Paperclip {...icon} /><span className="truncate" dir="auto">{file.name}</span><bdi>{formatFileSize(file.size)}</bdi>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
