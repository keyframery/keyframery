// Each outermost tag owns one UI SDK tree. Nested part tags are declarative input
// to that tree, so compound controls keep their context, focus and keyboard model.
import { createElement, lazy, Suspense } from "react"
import { createRoot } from "react-dom/client"

const parts = new Map()
const update = Symbol("update")
const names = { class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", autofocus: "autoFocus" }
const booleans = new Set(["disabled", "required", "readOnly", "autoFocus", "checked", "multiple", "hidden", "selected"])

function propsFor(node, host, schema) {
  const props = { ...schema?.defaults }
  for (const { name, value } of node.attributes) {
    if (node === host && ["id", "style", "slot", "example", "data-kf-element"].includes(name)) continue
    if (name === "style") {
      props.style = {}
      for (const key of node.style) props.style[key.startsWith("--") ? key : camel(key)] = node.style.getPropertyValue(key)
      continue
    }
    const key = names[name] ?? (/^(aria|data)-/.test(name) ? name : camel(name))
    if (/^on/i.test(key) || ["ref", "children", "dangerouslySetInnerHTML"].includes(key)) continue
    if (schema?.boolean.includes(key) || booleans.has(key)) props[key] = value !== "false"
    else if ((schema?.number.includes(key) || key === "speed") && Number.isFinite(+value)) props[key] = +value
    else props[key] = value
  }
  for (const key of schema?.events ?? []) {
    props[key] = (value, details) => {
      const event = new CustomEvent(key.slice(2).toLowerCase(), {
        bubbles: true, composed: true, cancelable: true, detail: { value, details, part: node.localName },
      })
      if (!host.dispatchEvent(event)) details?.cancel?.()
    }
  }
  return Object.assign(props, node.props)
}

function camel(name) {
  return name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
}

function render(node, host) {
  if (node.nodeType === Node.TEXT_NODE) return node.data.trim() ? node.data : null
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  const part = parts.get(node.localName)
  const children = Array.from(node === host ? host.source.childNodes : node.childNodes, child => render(child, host))
  return createElement(part?.view ?? node.localName, propsFor(node, host, part), ...children)
}

export function register(tag, view, schema, examples = {}) {
  if (customElements.get(tag)) return
  parts.set(tag, { view, ...schema })
  const variants = new Map(Object.entries(examples).map(([key, load]) => [key, lazy(load)]))

  customElements.define(tag, class extends HTMLElement {
    source = document.createDocumentFragment()
    #props = {}
    #root
    #changes = new MutationObserver(() => this[update]())

    get props() { return this.#props }
    set props(value) {
      this.#props = value
      this[update]()
    }

    connectedCallback() {
      // Upgrade values assigned by a host framework before this module loaded.
      if (Object.hasOwn(this, "props")) {
        const props = this.props
        delete this.props
        this.props = props
      }
      queueMicrotask(() => {
        if (!this.isConnected || this.#root) return
        for (let parent = this.parentElement; parent; parent = parent.parentElement) {
          // A separately loaded tag may upgrade after its parent rendered.
          // Re-read the parent's original markup with the newly available part.
          if (parts.has(parent.localName)) {
            parent[update]?.()
            return
          }
        }
        this.setAttribute("data-kf-element", "")
        this.source.append(...this.childNodes)
        this.#root = createRoot(this)
        this.#changes.observe(this, { attributes: true })
        this.#changes.observe(this.source, { attributes: true, childList: true, subtree: true, characterData: true })
        this[update]()
      })
    }

    [update]() {
      if (!this.#root) return
      const example = variants.get(this.getAttribute("example"))
      this.#root.render(example
        ? createElement(Suspense, { fallback: null }, createElement(example, this.props))
        : render(this, this))
    }

    disconnectedCallback() {
      queueMicrotask(() => {
        if (this.isConnected || !this.#root) return
        this.#changes.disconnect()
        this.#root.unmount()
        this.#root = undefined
        this.append(this.source)
      })
    }
  })
}
