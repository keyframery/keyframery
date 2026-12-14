import { onCleanup } from "solid-js"
import { cn } from "./utils"

const classes = new WeakMap<Element, string>()
export function rememberClass(node: HTMLElement, value: unknown) {
  if (typeof value === "string") classes.set(node, value)
  else classes.delete(node)
}

/** Clone only the painted labels, so the moving ink stays aligned without mounting a second control. */
export function mirrorLabels(rootSlot: string, itemSlot: string, box: string, copySlot?: string) {
  let observer: MutationObserver | undefined
  onCleanup(() => observer?.disconnect())
  return (row: HTMLSpanElement) => {
    observer?.disconnect()
    queueMicrotask(() => {
      const root = row.closest(`[data-slot="${rootSlot}"]`)
      if (!root || !row.isConnected) return
      const selector = `[data-slot="${itemSlot}"]`
      function refresh() {
        const items = root!.querySelectorAll(`:scope > ${selector}`)
        row.replaceChildren(...Array.from(items, (item) => {
          const copy = row.ownerDocument.createElement("span")
          copy.className = cn(box, classes.get(item))
          if (copySlot) copy.dataset.slot = copySlot
          for (const node of item.childNodes) copy.append(node.cloneNode(true))
          for (const el of copy.querySelectorAll("*")) {
            if (el.matches("input, select, textarea, button")) el.removeAttribute("name")
            for (const key of el.getAttributeNames()) {
              if (key === "id" || (key.startsWith("data-agent-") && key !== "data-agent-hidden")) el.removeAttribute(key)
            }
          }
          return copy
        }))
      }
      refresh()
      observer = new MutationObserver((records) => {
        if (records.some(({ target, type }) => {
          if (target === root) return type === "childList"
          const element = target instanceof Element ? target : target.parentElement
          const item = element?.closest(selector)
          return item?.parentElement === root && (element !== item || type !== "attributes")
        })) refresh()
      })
      observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
    })
  }
}
