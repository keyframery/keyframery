import type { Attachment } from "./data"

export { default as AttachmentInput } from "./comms/AttachmentInput.vue"
export { default as AttachmentLinks } from "./comms/AttachmentLinks.vue"

/** Files live in the demo store as data URLs (and Forward copies them), so each one stays small. */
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
