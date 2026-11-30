import type { AgentAction, AgentComponent, AgentStep } from "@ui-sdk/core/agent"

const ownership = "[aria-controls], [aria-owns]"

/** A popup can live outside its trigger's subtree. Follow both ARIA ownership attributes. */
export function ownedRegions(root: HTMLElement, accepts: (region: HTMLElement) => boolean = () => true) {
  const regions = new Set([root])
  for (const region of regions) {
    const controls = [...region.querySelectorAll<HTMLElement>(ownership)]
    if (region.matches(ownership)) controls.unshift(region)
    for (const control of controls) {
      const ids = [control.getAttribute("aria-controls"), control.getAttribute("aria-owns")].join(" ").trim().split(/\s+/)
      for (const id of ids) {
        const target = id && root.ownerDocument.getElementById(id)
        if (target && !target.contains(root) && accepts(target)) regions.add(target)
      }
    }
    if (regions.size > 100) break
  }
  return regions
}

const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toLowerCase()

export function matchesAction(action: AgentAction, ref: string) {
  if (ref === action.ref) return true
  const name = ` ${normalize(action.label ?? "")} `
  return name.includes(` ${normalize(ref)} `)
}

const words = (text: string) => ` ${normalize(text.replace(/[ßẞ]/g, "ss")).replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `

export function matchesStepAction(step: string, action: string) {
  return step === action || (action === "press" && ["click", "setValue"].includes(step)) ||
    (["press", "click", "reveal", "open", "setValue"].includes(step) && ["open", "setValue"].includes(action))
}

/** Resolve only unambiguous names. A later step can refer to a component that has yet to mount. */
export function plannedRef(step: AgentStep, snapshot: AgentComponent[]) {
  if (typeof step?.ref !== "string") return
  const raw = step.ref
  if (snapshot.some(({ ref }) => ref === raw)) return raw
  const parts = raw.split(">").map((part) => part.trim())
  const name = parts.pop()!
  const needle = words(name)
  if (!needle.trim()) return
  const candidates = snapshot.filter((entry) => entry.component !== "more" && !entry.offPage &&
    (!parts.length || parts.every((part) => words(entry.section ?? "").includes(words(part)))))
  const named = candidates.filter(({ label, row }) => words(`${label ?? ""} ${row ?? ""}`).includes(needle))
  const found = named.length ? named : candidates.filter(({ items, component }) =>
    (matchesStepAction(step.action, "open") && items?.some((item) => normalize(item.label) === normalize(name))) ||
    component === name || component.endsWith(`-${name}`))
  if (found.length === 1) return found[0].ref
  const able = found.filter(({ actions }) => actions.some((action) => matchesStepAction(step.action, action)))
  if (able.length === 1) return able[0].ref
}

/** beta.17 visits closed regions with these gates before it reaches the requested control. */
export function revealProbe({ action, component, args }: AgentAction) {
  return (action === "setOpen" && component === "collapsible" && args[0] === true) ||
    (action === "setPage" && component === "pagination") ||
    (action === "open" && component === "accordion") ||
    (action === "setValue" && ["accordion", "tabs", "navigation-menu"].includes(component))
}

export function visible(element: Element | undefined, doc: Document): element is Element {
  if (!element?.isConnected || element.ownerDocument !== doc || element.closest("[inert], [hidden], [aria-hidden=true]")) return false
  const modals = [...doc.querySelectorAll("dialog:modal")]
  if (modals.length && !modals.some((modal) => modal.contains(element))) return false
  const { width, height } = element.getBoundingClientRect()
  return width > 0 && height > 0 && (element.checkVisibility?.({ visibilityProperty: true }) ?? true)
}

export function defaultTarget(action: AgentAction, anchor: HTMLElement | null | undefined, doc: Document) {
  if (anchor && action.action === "press" && typeof action.args[0] === "string") {
    const name = normalize(action.args[0])
    for (const region of ownedRegions(anchor)) {
      const buttons = [...region.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"]')]
      if (region.matches('button, [role="button"]')) buttons.unshift(region)
      const button = buttons.find((el) => {
        const labels = el.getAttribute("aria-labelledby")?.split(/\s+/).map((id) => doc.getElementById(id)?.textContent).join(" ")
        const text = labels || el.getAttribute("aria-label") || el.textContent || el.getAttribute("value") || ""
        return normalize(text) === name && !el.closest("[data-agent-hidden]") && visible(el, doc)
      })
      if (button) return button
    }
  }
  return visible(anchor ?? undefined, doc) ? anchor ?? undefined : undefined
}

const controls = 'button, input, select, textarea, a[href], summary, [tabindex], [contenteditable], [role="button"], [role="checkbox"], [role="switch"], [role="radio"], [role="combobox"], [role="option"], [role="tab"], [role="slider"], [role^="menuitem"]'

/** Fit the preview in free space around the target, including its label and focus clearance. */
export function previewPosition(target: Element) {
  const doc = target.ownerDocument
  const { innerWidth, innerHeight } = doc.defaultView!
  const rect = target.getBoundingClientRect()
  const occupied = [...doc.querySelectorAll(controls)]
    .filter((el) => !el.closest("[data-agent-hidden], [hidden], [aria-hidden=true]") && visible(el, doc))
    .map((el) => el.getBoundingClientRect())
  occupied.push(rect)
  const height = 28
  const gap = 8
  const availableWidth = Math.min(240, innerWidth * 0.6)
  const clamp = (value: number, max: number) => Math.max(gap, Math.min(value, max - gap))
  for (const width of [availableWidth, Math.min(112, availableWidth)]) {
    const x = clamp(rect.left, innerWidth - width)
    const middle = clamp(rect.top + (rect.height - height) / 2, innerHeight - height)
    const row = (top: number) => {
      const edges = occupied
        .filter((box) => top < box.bottom + gap && top + height > box.top - gap)
        .flatMap((box) => [box.left - width - gap, box.right + gap])
        .filter((left) => left <= rect.right && left + width >= rect.left)
        .sort((a, b) => Math.abs(a - x) - Math.abs(b - x))
      return [x, ...edges].map((left) => [left, top])
    }
    const candidates = [
      ...row(rect.top - height - gap),
      [rect.right + gap, middle],
      [rect.left - width - gap, middle],
      ...row(rect.bottom + gap),
    ]
    for (const [left, top] of candidates) {
      if (left < gap || top < gap || left + width > innerWidth - gap || top + height > innerHeight - gap) continue
      if (occupied.some((box) => left < box.right + 4 && left + width > box.left - 4 &&
        top < box.bottom + 4 && top + height > box.top - 4)) continue
      return { x: left, y: top, width }
    }
  }
  return null
}

const secret = '[data-agent-secret], input[type="password"], input[autocomplete~="current-password"], input[autocomplete~="new-password"], input[autocomplete~="one-time-code"], input[autocomplete~="cc-number"], input[autocomplete~="cc-csc"]'
function redacted(value: unknown, seen = new Set<object>()): boolean {
  if (typeof value === "string") return value.includes("[redacted]")
  if (!value || typeof value !== "object" || seen.has(value)) return false
  seen.add(value)
  return Object.values(value).some((item) => redacted(item, seen))
}

export function privateValue(action: AgentAction, anchor?: Element | null, target?: Element) {
  return redacted(action.args) || [anchor, target].some((el) => !!(el?.closest(secret) || el?.querySelector(secret)))
}

/** Scroll just the target's clipping ancestors, up to the supplied scope or the viewport. */
export function scrollToTarget(target: Element, scope: HTMLElement | null) {
  const win = target.ownerDocument.defaultView
  if (!win) return
  const boundary = scope?.contains(target) ? scope : target.closest("dialog:modal")
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    const css = win.getComputedStyle(parent)
    if (/(auto|scroll)/.test(css.overflow + css.overflowX + css.overflowY)) {
      const rect = target.getBoundingClientRect()
      const frame = parent.getBoundingClientRect()
      const top = rect.top < frame.top + 8 || rect.bottom > frame.bottom - 8
        ? rect.top - frame.top - (parent.clientHeight - rect.height) / 2 : 0
      const left = rect.left < frame.left + 8 || rect.right > frame.right - 8
        ? rect.left - frame.left - (parent.clientWidth - rect.width) / 2 : 0
      if (top || left) parent.scrollBy({ top, left, behavior: "instant" })
    }
    if (parent === boundary) break
  }
  const rect = target.getBoundingClientRect()
  if (rect.bottom > win.innerHeight - 12 || rect.top < 12) {
    win.scrollBy({ top: rect.top - (win.innerHeight - rect.height) / 2, behavior: "instant" })
  }
}
