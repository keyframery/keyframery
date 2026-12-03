import { Decoration, DecorationSet } from "prosemirror-view"
import type { EditorState, Transaction } from "prosemirror-state"
import type { EditorQuery } from "@/components/keyframery/core/rich-text-editor-engine-core"
import { newStructuralId, safeImage, type UrlPolicy } from "@/components/keyframery/core/rich-text-editor-model-core"

export type UploadResult = { src: string; alt?: string; title?: string }
export type UploadImage = (file: File, context: {
  signal: AbortSignal
  id: string
  onProgress: (progress: number) => void
}) => Promise<UploadResult>
export type ImageUploadState = {
  id: string
  name: string
  state: "needs-alt" | "uploading" | "error"
  progress: number
}
export type UploadOptions = { alt?: string; decorative?: boolean; event?: Event; position?: number; reason?: "drop" | "paste" | "insert-image"; replaceQuery?: EditorQuery }

type Replacement = { from: number; to: number; text: string }

type UploadJob = ImageUploadState & {
  file: File
  alt: string
  controller?: AbortController
  objectUrl: string
  position: number
  undoDepth: number
  replacement?: Replacement
  event?: Event
}

export function acceptsImage(file: Pick<File, "type" | "size">, maxBytes = 10 * 1024 * 1024) {
  return ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)
    && file.size > 0 && file.size <= maxBytes
}

const signatures = {
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/gif": [0x47, 0x49, 0x46, 0x38],
  "image/webp": [0x52, 0x49, 0x46, 0x46],
}

async function isImage(file: File) {
  const signature = signatures[file.type as keyof typeof signatures]
  if (!signature) return false
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  return signature.every((byte, index) => bytes[index] === byte)
    && (file.type !== "image/webp" || String.fromCharCode(...bytes.subarray(8)) === "WEBP")
}

export function createUploads(host: HTMLElement, settings: {
  options(): { uploadImage?: UploadImage; imagePolicy?: UrlPolicy; maxImageBytes?: number }
  insert(job: Pick<UploadJob, "position" | "id" | "alt" | "event" | "replacement">, result: UploadResult): boolean
  show(states: ImageUploadState[]): void
  enabled(): boolean
}) {
  const jobs = new Map<string, UploadJob>()
  const url = host.ownerDocument.defaultView?.URL ?? URL
  let inserting: string | undefined

  function publish() {
    settings.show(Array.from(jobs.values(), ({ id, name, state, progress }) => ({ id, name, state, progress })))
  }

  function drop(id: string) {
    const job = jobs.get(id)
    if (!job) return false
    job.controller?.abort()
    url.revokeObjectURL(job.objectUrl)
    jobs.delete(id)
    return true
  }

  function remove(id: string) {
    if (drop(id)) publish()
  }

  async function start(job: UploadJob) {
    const upload = settings.options().uploadImage
    if (!upload || !settings.enabled()) return
    job.controller?.abort()
    const controller = new AbortController()
    const current = () => jobs.get(job.id) === job && !controller.signal.aborted
    job.controller = controller
    job.state = "uploading"
    job.progress = 0
    publish()
    try {
      if (!await isImage(job.file) || !current()) throw new Error("Unsupported image")
      const result = await upload(job.file, {
        id: job.id,
        signal: controller.signal,
        onProgress(progress) {
          if (current() && Number.isFinite(progress)) {
            job.progress = Math.min(1, Math.max(0, progress))
            publish()
          }
        },
      })
      if (!current()) return
      const src = safeImage(result?.src, settings.options().imagePolicy)
      if (!src || !settings.enabled()) throw new Error("Image upload rejected")
      inserting = job.id
      let accepted: boolean
      try {
        accepted = settings.insert(job, { src, title: result.title })
      } finally {
        inserting = undefined
      }
      if (!accepted) throw new Error("Image insertion rejected")
      job.controller = undefined
      remove(job.id)
    } catch {
      if (current()) {
        job.state = "error"
        publish()
      }
    }
  }

  return {
    add(files: readonly File[], position: number, undoDepth: number, options: UploadOptions = {}, replacement?: Replacement) {
      if (!settings.options().uploadImage || !settings.enabled()) return false
      let added = false
      for (const file of files) {
        if (!acceptsImage(file, settings.options().maxImageBytes)) continue
        const id = newStructuralId()
        const job: UploadJob = {
          id, name: file.name, file, alt: "", event: options.event,
          objectUrl: url.createObjectURL(file), position, undoDepth, replacement: added ? undefined : replacement,
          state: "needs-alt", progress: 0,
        }
        jobs.set(id, job)
        added = true
        if (options.decorative || options.alt?.trim()) {
          job.alt = options.decorative ? "" : options.alt!.trim().slice(0, 500)
          void start(job)
        }
      }
      if (added) publish()
      return added
    },
    complete(id: string, alt: string, decorative = false) {
      const job = jobs.get(id)
      if (!job || job.state !== "needs-alt" || typeof alt !== "string" || (!alt.trim() && !decorative) || alt.length > 500) return
      job.alt = decorative ? "" : alt.trim()
      void start(job)
    },
    retry(id: string) {
      const job = jobs.get(id)
      if (job?.state === "error") void start(job)
    },
    remove,
    cancelLast(undoDepth: number) {
      const last = Array.from(jobs.values()).at(-1)
      if (!last || undoDepth > last.undoDepth) return false
      remove(last.id)
      return true
    },
    clear() {
      if (!jobs.size) return
      for (const id of jobs.keys()) drop(id)
      publish()
    },
    map(transactions: readonly Transaction[]) {
      let removed = false
      let association = inserting ? -1 : 1
      for (const job of jobs.values()) {
        if (job.id === inserting) {
          association = 1
          continue
        }
        for (const transaction of transactions) {
          const result = transaction.mapping.mapResult(job.position, association)
          if (result.deletedAcross) {
            removed = drop(job.id) || removed
            break
          }
          job.position = result.pos
          if (job.replacement) {
            const { from, to, text } = job.replacement
            job.replacement = { from: transaction.mapping.map(from, 1), to: transaction.mapping.map(to, -1), text }
          }
        }
      }
      return removed
    },
    publish,
    decorations(state: EditorState) {
      return DecorationSet.create(state.doc, Array.from(jobs.values(), (job) =>
        Decoration.widget(job.position, () => {
          const status = host.ownerDocument.createElement("span")
          status.dataset.slot = "rich-text-editor-upload-status"
          status.dataset.uploadState = job.state
          status.contentEditable = "false"
          const image = host.ownerDocument.createElement("img")
          image.src = job.objectUrl
          image.alt = ""
          status.append(image, host.ownerDocument.createTextNode(
            job.state === "needs-alt" ? "Add image description" : job.state === "uploading" ? "Uploading image…" : "Image upload failed",
          ))
          return status
        }, { side: -1, key: `${job.id}-${job.state}` })))
    },
  }
}
