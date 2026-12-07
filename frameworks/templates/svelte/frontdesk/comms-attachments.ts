import type { Attachment } from "./data"

/** The demo stores small attachment data URLs so forwarding preserves the same file. */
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
