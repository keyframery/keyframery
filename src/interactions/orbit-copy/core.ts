import { bindDrag, css, definePrimitive, dragThreshold } from "@ui-sdk/core"
import { motion } from "../engine"

// Keep the original data-copy-url and data-copy-title attributes working.
const link = { url: "https://keyframery.com", title: "Keyframery" }
type Link = typeof link
const escapeHTML = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

function copyLink(el: HTMLElement) {
  const legacy = el.closest<HTMLElement>("[data-copy-url]")?.dataset
  const value = el.closest("[data-kf-orbit-url]")?.getAttribute("data-kf-orbit-url")
  const title = el.closest("[data-kf-orbit-title]")?.getAttribute("data-kf-orbit-title")?.trim()
  if (value == null && legacy?.copyUrl) return { url: legacy.copyUrl, title: title || (legacy.copyTitle ?? legacy.copyUrl) }
  const url = value?.trim() ?? link.url
  // The HTML and Markdown formats may be pasted into a live page.
  const valid = /^https?:\/\//i.test(url) && URL.canParse(url)
  return { url: valid ? url : "", title: title || link.title }
}

export const formats = [
  { id: "title", name: "Title", write: ({ title }: Link) => title },
  { id: "url", name: "Link", write: ({ url }: Link) => url },
  { id: "md", name: "Markdown", write: ({ title, url }: Link) => "[" + title.replace(/[\\[\]]/g, "\\$&") + "](<" + url.replaceAll(">", "%3E") + ">)" },
  { id: "html", name: "HTML", write: ({ title, url }: Link) => '<a href="' + escapeHTML(url) + '">' + escapeHTML(title) + "</a>" },
]

type State = {
  open: boolean; hot: number; copied: number; drag: boolean; x: number; y: number
  error: boolean; link: Link; primary: number; hover: boolean
}
const closed = { open: false, hot: -1, drag: false, x: 0, y: 0 }
const byId = (id: string) => formats.findIndex((f) => f.id === id)
function view(s: State) {
  const index = s.hot >= 0 ? s.hot : s.copied >= 0 ? s.copied : s.primary
  const format = formats[index]
  return {
    status: s.error ? "Select the text to copy" : s.copied >= 0 ? format.name + " copied" : "",
    label: s.error ? "Copy again" : s.copied >= 0 ? "Copied" : s.hot < 0 && index === 1 ? "Copy link" : "Copy " + format.name,
    sample: s.link.url ? format.write(s.link) : "Enter an HTTP or HTTPS link.",
  }
}

// Lay the characters along the very curve the user is pulling. The start of
// the line never moves. A target captures its tip before the pointer reaches it.
function draw(el: HTMLCanvasElement, s: State) {
  const ctx = el.getContext("2d")
  if (!ctx) return
  if (!s.drag) {
    ctx.clearRect(0, 0, el.width, el.height)
    return
  }
  const box = el.getBoundingClientRect()
  const scale = Math.min(devicePixelRatio || 1, 2)
  const w = box.width, h = box.height
  if (el.width !== Math.round(w * scale) || el.height !== Math.round(h * scale)) {
    el.width = Math.round(w * scale)
    el.height = Math.round(h * scale)
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const start = { x: w / 2, y: h - 69 }
  const dx = s.x - start.x, dy = s.y - start.y
  const bend = Math.min(1, Math.hypot(dx, dy) / 95)
  const control = { x: start.x + .07 * dx, y: start.y + .84 * dy }
  const point = (t: number) => ({
    x: (1 - t) ** 2 * start.x + 2 * (1 - t) * t * control.x + t * t * s.x,
    y: (1 - t) ** 2 * start.y + 2 * (1 - t) * t * control.y + t * t * s.y,
  })
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.quadraticCurveTo(control.x, control.y, s.x, s.y)
  ctx.lineCap = "round"
  ctx.lineWidth = 5 - bend * 3
  ctx.strokeStyle = "#4b82ff"
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(s.x, s.y, s.hot < 0 ? 6 : 4, 0, 2 * Math.PI)
  ctx.fillStyle = "#467aff"
  ctx.fill()
  if (s.hot < 0) return
  const fragment = [".txt", "https://", "[ ]( )", "<a>"][s.hot]
  ctx.font = "bold 12px monospace"
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"
  const step = Math.min(.085, 9 / Math.max(1, Math.hypot(dx, dy)))
  for (let i = 0; i < fragment.length; i++) {
    const t = .425 + (i - (fragment.length - 1) / 2) * step
    const p = point(t), ahead = point(t + .01)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(Math.atan2(ahead.y - p.y, ahead.x - p.x))
    ctx.fillText(fragment[i], 0, dx < 0 ? -12 : 12)
    ctx.restore()
  }
}

export const orbitCopy = definePrimitive({
  name: "orbit-copy",
  state: (): State => ({ ...closed, copied: -1, error: false, link, primary: 1, hover: true }),
  controlled: ["open", "link"],
  api: (context) => {
    const { store } = context
    let stop: (() => void) | undefined
    let reset: ReturnType<typeof setTimeout> | undefined
    let revision = 0
    context.onDestroy(() => { stop?.(); clearTimeout(reset); revision++ })

    function close() {
      stop?.()
      stop = undefined
      store.set(closed)
    }

    function reveal() {
      if (!store.get().open) {
        clearTimeout(reset)
        store.set({ open: true, error: false, copied: -1 })
      }
    }

    async function copy(index = store.get().primary) {
      const format = formats[index]
      if (!format || !store.get().link.url) return
      const action = ++revision
      const text = format.write(store.get().link)
      clearTimeout(reset)
      const root = context.element("root")
      const focused = root?.contains(root.ownerDocument.activeElement)
      try {
        await navigator.clipboard.writeText(text)
        if (action !== revision) return
        store.set({ ...closed, copied: index, error: false })
        root?.dispatchEvent(new CustomEvent("link-copied", { bubbles: true, detail: { format: format.id, text } }))
        reset = setTimeout(() => store.set({ copied: -1 }), 1750)
      } catch {
        if (action !== revision) return
        store.set({ ...closed, copied: index, error: true })
      }
      if (focused && root?.contains(root.ownerDocument.activeElement)) context.element("button")?.focus({ preventScroll: true })
    }

    function focus(index: number) {
      reveal()
      const n = (index + formats.length) % formats.length
      store.set({ hot: n })
      context.element("format", formats[n].id)?.focus({ preventScroll: true })
    }

    return {
      copy, close, reveal,
      toggle() {
        if (store.get().open) close()
        else reveal()
      },
      hover(index: number) {
        if (store.get().open && !store.get().drag) store.set({ hot: index })
      },
      leave() {
        const root = context.element("root")
        if (!store.get().drag && !root?.querySelector(".oc-key:focus-visible")) close()
      },
      key(e: KeyboardEvent) {
        const { hot, primary } = store.get()
        if (e.key === "Escape") {
          e.preventDefault()
          close()
          context.element("button")?.focus()
        } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
          e.preventDefault()
          focus(e.key === "Home" ? 0 : e.key === "End" ? formats.length - 1 : hot < 0 ? primary :
            hot + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1))
        }
      },
      pull(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0 || !event.isPrimary) return
        const wire = context.element("wire")
        if (!wire) return
        stop?.()
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: (point) => {
            reveal()
            const area = wire.getBoundingClientRect()
            const x = point.x - area.left, y = point.y - area.top
            let tip = { x, y }, hot = -1, nearest = 54
            for (const [i, format] of formats.entries()) {
              const target = context.element("format", format.id)!
              const tx = target.offsetLeft + target.offsetWidth / 2
              const ty = target.offsetTop + target.offsetHeight / 2
              const distance = Math.hypot(tx - x, ty - y)
              if (distance < nearest) {
                nearest = distance
                hot = i
                tip = { x: tx + (x - tx) * .15, y: ty + (y - ty) * .15 }
              }
            }
            store.set({ drag: true, hot, ...tip })
          },
          onEnd: (_event, canceled) => {
            stop = undefined
            if (canceled || store.get().hot < 0) close()
            else void copy(store.get().hot)
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof view>>({
      state: view,
      attrs: (s) => ({
        "data-kf-engine": motion ? "motion" : undefined,
        "data-primary": formats[s.primary].id, "data-invalid": s.link.url ? undefined : "",
        "data-open": s.open ? "" : undefined, "data-pulling": s.drag ? "" : undefined,
        "data-copied": !s.error ? formats[s.copied]?.id : undefined,
        "data-fallback": s.error ? "" : undefined, "data-aim": formats[s.hot]?.id,
      }),
      bind: (el, { api, store }) => {
        const name = el.closest("[data-kf-orbit-format]")?.getAttribute("data-kf-orbit-format")
        const index = formats.findIndex((format) => format.name === name)
        const hover = !el.closest('[data-kf-orbit-hover="false"]')
        store.set({ link: copyLink(el), primary: index < 0 ? 1 : index, hover })
        const outside = (e: Event) => { if (store.get().open && !el.contains(e.target as Node)) api.close() }
        el.ownerDocument.addEventListener("pointerdown", outside)
        el.ownerDocument.addEventListener("focusin", outside)
        return () => {
          el.ownerDocument.removeEventListener("pointerdown", outside)
          el.ownerDocument.removeEventListener("focusin", outside)
        }
      },
      on: { keydown: (e, { api }) => api.key(e) },
    }),
    orbit: slot({
      on: { pointerleave: (e, { api }) => { if (e.pointerType === "mouse") api.leave() } },
    }),
    button: slot({
      attrs: (s) => ({ type: "button", "aria-label": view(s).label, disabled: s.link.url ? undefined : "" }),
      press: ({ api }) => api.copy(),
      on: {
        pointerenter: (e, { api, store }) => { if (store.get().hover && e.pointerType === "mouse" && !e.buttons) api.reveal() },
        pointerdown: (e, { api, el }) => api.pull(e, el!),
      },
    }),
    expand: slot({
      attrs: (s) => ({ type: "button", "aria-label": "Copy formats", "aria-expanded": String(s.open), disabled: s.link.url ? undefined : "" }),
      press: ({ api }) => api.toggle(),
    }),
    format: slot<{ value: string }>({
      props: { value: "key" },
      bind: (el, { store, key }) => {
        if (!motion) return
        const drive = motion
        let open = store.get().open
        let position = open ? 1 : 0
        let stop: (() => void) | undefined
        const unsubscribe = store.subscribe(() => {
          const next = store.get()
          if (next.open === open) return
          open = next.open
          stop?.()
          const from = position, to = open ? 1 : 0
          stop = drive(el, open ? 490 : 365, (t) => {
            position = from + (to - from) * t
            el.style.setProperty("--oc-flight-position", String(position))
          }, { ease: open ? "spring" : "house", delay: open && !next.drag ? 23 * byId(key) : 0 })
        })
        return () => { stop?.(); unsubscribe() }
      },
      attrs: (s, { key }) => {
        const i = byId(key)
        return {
          type: "button", "aria-label": "Copy " + formats[i].name,
          tabindex: s.open ? "0" : "-1",
          "aria-hidden": s.open ? undefined : "true",
          "data-format": key, "data-chosen": s.hot === i ? "" : undefined,
          style: css({ "--oc-index": String(i) }),
        }
      },
      press: ({ api, key }) => api.copy(byId(key)),
      on: {
        pointerenter: (_e, { api, key }) => api.hover(byId(key)),
        pointerleave: (_e, { api }) => api.hover(-1),
        focus: (_e, { api, key }) => api.hover(byId(key)),
      },
    }),
    wire: slot({
      bind: (el, { store }) => store.subscribe(() => draw(el as HTMLCanvasElement, store.get())),
    }),
  }),
  agent: { actions: ["reveal", "close"] },
})
