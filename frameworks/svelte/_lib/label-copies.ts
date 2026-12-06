import type { Attachment } from "svelte/attachments"
import { cn } from "./utils"

const itemClasses = new WeakMap<HTMLElement, string>()
const refreshLabels = new WeakMap<HTMLElement, () => void>()
const segmentedRoot = '[data-slot="segmented-control"]'

/** Segmented-control copies inherit the caller's string class, without the interactive item's classes. */
export function rememberSegmentClass(className: unknown): Attachment<HTMLElement> {
  return (item) => {
    if (typeof className === "string") itemClasses.set(item, className)
    const root = item.closest<HTMLElement>(segmentedRoot)
    if (root) refreshLabels.get(root)?.()
    return () => itemClasses.delete(item)
  }
}

/** Svelte snippets don't expose a child tree. Mirror the painted labels without mounting a second control. */
export function mirrorLabels(
  rootSlot: "tabs-list" | "segmented-control",
  itemSlot: "tabs-tab" | "segmented-control-item",
  boxClass: string,
  copySlot?: "segmented-control-item-copy",
): Attachment<HTMLSpanElement> {
  return (row) => {
    const root = row.closest<HTMLElement>(`[data-slot="${rootSlot}"]`)
    if (!root) return

    const selector = `[data-slot="${itemSlot}"]`
    const update = () => {
      const copies = Array.from(root.querySelectorAll<HTMLElement>(`:scope > ${selector}`), (item) => {
        const copy = row.ownerDocument.createElement("span")
        copy.className = cn(boxClass, itemClasses.get(item))
        if (copySlot) copy.dataset.slot = copySlot

        for (const node of item.childNodes) {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
            copy.append(node.cloneNode(true))
          }
        }
        // These are decorative copies. Only the real labels own IDs, agent metadata, and form values.
        for (const element of copy.querySelectorAll("*")) {
          if (element.matches("input, select, textarea, button")) element.removeAttribute("name")
          for (const name of element.getAttributeNames()) {
            if (name === "id" || (name.startsWith("data-agent-") && name !== "data-agent-hidden")) {
              element.removeAttribute(name)
            }
          }
        }
        return copy
      })
      row.replaceChildren(...copies)
    }

    if (copySlot) refreshLabels.set(root, update)
    update()
    const observer = new MutationObserver((records) => {
      if (records.some(({ target, type }) => {
        if (target === root) return type === "childList"
        const element = target instanceof Element ? target : target.parentElement
        const item = element?.closest(selector)
        // A label's own text can change too (a language switch); only the item's own attributes are skipped.
        return item?.parentElement === root && (element !== item || type !== "attributes")
      })) update()
    })
    observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
    return () => {
      observer.disconnect()
      if (copySlot) refreshLabels.delete(root)
      row.replaceChildren()
    }
  }
}
