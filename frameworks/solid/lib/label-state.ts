import { onCleanup } from "solid-js"

export function labelState(forward?: (node: HTMLLabelElement) => void) {
  let dispose: (() => void) | undefined
  onCleanup(() => dispose?.())
  return (node: HTMLLabelElement) => {
    dispose?.()
    forward?.(node)
    const doc = node.ownerDocument
    const control = () => doc.getElementById(node.htmlFor) ?? node
    const focus = () => {
      if (control().contains(doc.activeElement) || node.contains(doc.activeElement)) node.setAttribute("data-focused", "true")
      else node.removeAttribute("data-focused")
    }
    const invalid = () => {
      const selector = '[aria-invalid="true"],[data-invalid]'
      if (control().matches(selector) || control().querySelector(selector)) node.setAttribute("data-invalid", "true")
      else node.removeAttribute("data-invalid")
    }
    const observer = new MutationObserver(invalid)
    const onMount = () => {
      focus()
      invalid()
      observer.observe(control(), { attributes: true, subtree: true, attributeFilter: ["aria-invalid", "data-invalid"] })
    }
    queueMicrotask(() => { if (node.isConnected) onMount() })
    doc.addEventListener("focusin", focus)
    doc.addEventListener("focusout", focus)
    dispose = () => {
      observer.disconnect()
      doc.removeEventListener("focusin", focus)
      doc.removeEventListener("focusout", focus)
    }
  }
}
