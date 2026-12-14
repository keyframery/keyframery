import { onCleanup } from "solid-js"

/* The SDK owns focus. Only move the CSS anchor following pointer or keyboard focus. */
export function highlight(kind: "tree" | "toolbar", forward?: (node: HTMLElement) => void) {
  const selector = kind === "tree" ? '[data-slot="tree-label"]' : '[data-slot="toolbar-button"],[data-slot="toolbar-link"],[data-slot="toggle"]'
  const marker = `data-kf-${kind}-hl`
  let dispose: (() => void) | undefined
  onCleanup(() => dispose?.())
  return (root: HTMLElement) => {
    dispose?.()
    forward?.(root)
    const controller = new AbortController()
    const options = { signal: controller.signal }
    let hovering = false
    let timer: ReturnType<typeof setTimeout> | undefined
    function mark(target: EventTarget | null) {
      const row = target instanceof Element && (target.closest(selector) ?? (kind === "tree" && target.querySelector(`:scope > ${selector}`)))
      if (!row || !root.contains(row) || row.hasAttribute("data-disabled")) {
        root.setAttribute("data-kf-idle", "")
        return
      }
      for (const old of root.querySelectorAll(`[${marker}]`)) if (old !== row) old.removeAttribute(marker)
      row.setAttribute(marker, "")
      root.removeAttribute("data-kf-idle")
      if (!timer) timer = setTimeout(() => root.setAttribute("data-kf-glide", ""), 40)
    }
    root.addEventListener("pointerover", (e) => { hovering = true; mark(e.target) }, options)
    root.addEventListener("pointerleave", () => { hovering = false; mark(root.querySelector(":focus-visible")) }, options)
    root.addEventListener("focusin", (e) => {
      if (!hovering && e.target instanceof Element && e.target.matches(":focus-visible")) mark(e.target)
    }, options)
    root.addEventListener("focusout", (e) => {
      if (!hovering && !root.contains(e.relatedTarget as Node | null)) mark(null)
    }, options)
    dispose = () => {
      clearTimeout(timer)
      controller.abort()
    }
  }
}
