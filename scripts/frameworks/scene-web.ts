// UI SDK owns the element, its lifecycle and the behavior of each native part.
// Only the scene's text, attributes and keyed lists change between renders.
import type { Part, PrimitiveInstance } from "@ui-sdk/core"
import { applyAttrs, attrs, bind, partState, present } from "@ui-sdk/core/renderer"

type Props = Record<string, string | number | boolean>
type Child = string | number | Row
type Row = { tag: string; props: Props; children: Child[] }
type Mounted = {
  node: Element | Text
  children: Map<string, Mounted>
  part?: Part
  unbind?: () => void
}

export function element(tag: string, props: Props, ...children: Child[]): Row {
  return { tag, props, children }
}

function remove(item: Mounted) {
  for (const child of item.children.values()) remove(child)
  item.unbind?.()
  item.node.remove()
}

function update(instance: PrimitiveInstance, parent: Mounted, rows: Child[]) {
  const before = parent.children
  const after = new Map<string, Mounted>()
  const container = parent.node as Element
  let cursor = container.firstChild
  for (const [index, row] of rows.entries()) {
    const spec = typeof row === "object" ? row : null
    const key = String(spec?.props.key ?? index)
    let item = before.get(key)
    const part = item?.part ?? (spec?.props.part
      ? instance.part(spec.props.part, { value: spec.props.value })
      : undefined)
    if (part && !present(part)) continue

    if (!item) {
      const doc = container.ownerDocument
      const node = !spec ? doc.createTextNode("")
        : spec.tag === "svg" || container.namespaceURI === "http://www.w3.org/2000/svg"
          ? doc.createElementNS("http://www.w3.org/2000/svg", spec.tag)
          : doc.createElement(spec.tag)
      item = { node, part, children: new Map() }
    }
    before.delete(key)
    after.set(key, item)
    const node = item.node
    if (node !== cursor) container.insertBefore(node, cursor)
    cursor = node.nextSibling
    if (!spec) {
      if (node.nodeValue !== String(row)) node.nodeValue = String(row)
      continue
    }
    const el = node as HTMLElement
    for (const [name, value] of Object.entries(spec.props)) {
      if (name === "part" || name === "key" || (part && name === "value")) continue
      if (typeof value === "boolean") el.toggleAttribute(name, value)
      else if (el.getAttribute(name) !== String(value)) el.setAttribute(name, String(value))
    }
    if (part) applyAttrs(el, attrs(part))
    if (spec.children.length || item.children.size) update(instance, item, spec.children)
    if (part && !item.unbind) item.unbind = bind(part, el)
  }
  for (const child of before.values()) remove(child)
  parent.children = after
}

export function scene<State>(view: (state: State) => Row) {
  return (host: HTMLElement, instance: PrimitiveInstance) => {
    host.classList.add("kf-" + instance.name)
    const root = instance.part("root")
    const tree: Mounted = { node: host, children: new Map() }
    const draw = () => update(instance, tree, [view(partState(root))])
    draw()
    const stop = instance.subscribe(draw)
    return () => {
      stop()
      for (const child of tree.children.values()) remove(child)
    }
  }
}
