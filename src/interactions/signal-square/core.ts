import { definePrimitive } from "@ui-sdk/core"
import { motion } from "../engine"
import { encode, limit, type Matrix } from "./qr"

const origin = "https://keyframery.com/"
type State = { draft: string; url: string; error: string; status: string }
type Point = { x: number; y: number; size: number }
const clamp = (v: number) => Math.min(1, Math.max(0, v))

function address(draft: string) {
  const input = draft.trim()
  try {
    const url = new URL(/^[a-z][\w+.-]*:\/\//i.test(input) ? input : "https://" + input)
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      (!url.hostname.includes(".") && !url.hostname.startsWith("[") && url.hostname !== "localhost")) throw new Error()
    if (url.href.length > limit) return { url: "", error: "Use a shorter link (up to 271 bytes)." }
    return { url: url.href, error: "" }
  } catch {
    return { url: "", error: "Enter a web address." }
  }
}

function dots(matrix: Matrix) {
  const points = new Map<number, Point>()
  const { side, cells } = matrix
  const size = 1 / (side + 8)
  for (let i = 0; i < cells.length; i++) if (cells[i]) {
    points.set(i, { x: (4.5 + i % side) * size, y: (4.5 + Math.floor(i / side)) * size, size })
  }
  return points
}

function point(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, round: number) {
  const w = ctx.canvas.width
  const d = Math.max(.01, size * w)
  ctx.moveTo(x * w, y * w)
  ctx.roundRect(x * w - d / 2, y * w - d / 2, d, d, d * round)
}

// Preserve identical modules. Only changed pieces lift, fly in an arc and
// dock in the new grid. A version change rebuilds the full field.
function trajectory(before: Matrix | null, after: Matrix) {
  const previous = before ? dots(before) : new Map<number, Point>()
  const next = dots(after)
  const still: Point[] = []
  if (before?.side === after.side) {
    for (const [i, item] of next) {
      if (previous.delete(i)) {
        next.delete(i)
        still.push(item)
      }
    }
  }
  const from = [...previous.values()], to = [...next.values()]
  const paths = Array.from({ length: Math.max(from.length, to.length) }, (_, i) => {
    const angle = i * 2.39996
    const source = { x: .5 + .37 * Math.sin(angle), y: 1.02 + .13 * Math.cos(angle), size: 0 }
    return {
      a: from[i] ?? source, b: to[i] ?? source,
      arc: .078 * Math.sin(angle), lift: .08 + (i * .013) % .18,
      delay: ((i * .637) % .17) + .22 * (to[i]?.x ?? .5),
    }
  })
  return (ctx: CanvasRenderingContext2D, progress: number) => {
    const w = ctx.canvas.width
    ctx.clearRect(0, 0, w, w)
    ctx.fillStyle = "#101b5c"
    ctx.beginPath()
    for (const p of still) point(ctx, p.x, p.y, p.size * .982, .24)
    for (const { a, b, delay } of paths) {
      const t = clamp((progress - delay) / .61)
      if (t === 0 || t === 1) {
        const p = t ? b : a
        if (p.size) point(ctx, p.x, p.y, p.size * .982, .24)
      }
    }
    ctx.fill()
    if (progress === 1) return
    ctx.fillStyle = "#385bff"
    ctx.beginPath()
    for (const { a, b, delay, arc, lift } of paths) {
      const t = clamp((progress - delay) / .61)
      if (t <= 0 || t >= 1) continue
      const s = t * t * (3 - 2 * t), curl = 4 * s * (1 - s)
      point(ctx, a.x + (b.x - a.x) * s + curl * arc, a.y + (b.y - a.y) * s - curl * lift,
        (a.size + (b.size - a.size) * s) * (.982 - .35 * curl), .48)
    }
    ctx.fill()
  }
}

function stamp(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!
  canvas.width = canvas.height = 900
  let last: Matrix | null = null
  let stop: (() => void) | undefined
  function show(url: string, replay = false) {
    stop?.()
    if (!url) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      last = null
      return
    }
    const next = encode(url)
    const animate = trajectory(replay ? null : last, next)
    last = next
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animate(ctx, 1)
      return
    }
    const ms = replay ? 950 : 680
    if (motion) {
      stop = motion(canvas, ms, (progress) => animate(ctx, progress), { ease: "linear" })
    } else {
      const start = performance.now()
      const pace = Number(getComputedStyle(canvas).getPropertyValue("--kf-speed")) || 1
      let frame = 0
      const advance = (now: number) => {
        const t = clamp((now - start) / (ms * pace))
        animate(ctx, t)
        if (t < 1) frame = requestAnimationFrame(advance)
      }
      frame = requestAnimationFrame(advance)
      stop = () => cancelAnimationFrame(frame)
    }
  }
  return { show, dispose: () => stop?.() }
}

// Render from the encoded URL, never a screenshot of an unfinished transition.
function picture(url: string) {
  const matrix = encode(url)
  const scale = 24
  const output = document.createElement("canvas")
  output.width = output.height = (matrix.side + 8) * scale
  const ctx = output.getContext("2d")!
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, output.width, output.height)
  ctx.fillStyle = "#101b5c"
  matrix.cells.forEach((bit, i) => {
    if (bit) ctx.fillRect((4 + i % matrix.side) * scale, (4 + Math.floor(i / matrix.side)) * scale, scale, scale)
  })
  return new Promise<Blob>((resolve, reject) => output.toBlob((blob) => blob ? resolve(blob) : reject()))
}

const caption = (state: State) => ({ message: state.error || state.status, url: state.url })
export const signalSquare = definePrimitive({
  name: "signal-square",
  state: (): State => ({ draft: origin, url: origin, error: "", status: "" }),
  controlled: ["url"],
  api: ({ store, onDestroy, element }) => {
    let code: ReturnType<typeof stamp> | undefined
    let note: ReturnType<typeof setTimeout> | undefined
    let revision = 0
    function notify(id: number, status: string) {
      if (id !== revision) return
      clearTimeout(note)
      store.set({ status })
      note = setTimeout(() => store.set({ status: "" }), 1700)
    }
    onDestroy(() => { code?.dispose(); clearTimeout(note); revision++ })
    return {
      mount(canvas: HTMLCanvasElement) {
        code = stamp(canvas)
        code.show(store.get().url, true)
        let prev = store.get().url
        return store.subscribe(() => {
          const url = store.get().url
          if (url !== prev) code?.show(url)
          prev = url
        })
      },
      edit(draft: string) {
        revision++
        store.set({ draft, ...address(draft), status: "" })
      },
      replay() { code?.show(store.get().url, true) },
      async save() {
        const { url } = store.get()
        if (!url) return
        const id = ++revision
        try {
          const blob = await picture(url)
          if (id !== revision) return
          const ready = element("root")?.dispatchEvent(new CustomEvent("qr-export", {
            bubbles: true, cancelable: true, detail: { url, blob },
          }))
          if (ready) {
            const link = document.createElement("a")
            link.href = URL.createObjectURL(blob)
            link.download = "signal-square.png"
            link.click()
            setTimeout(() => URL.revokeObjectURL(link.href), 2000)
          }
          notify(id, "PNG ready")
        } catch { notify(id, "Couldn’t save the image") }
      },
      async copy() {
        const { url } = store.get()
        if (!url) return
        const id = ++revision
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": picture(url) })])
          notify(id, "QR image copied")
        } catch { notify(id, "Use Save PNG to keep the image") }
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof caption>>({
      state: caption,
      attrs: (s) => ({ "data-kf-engine": motion ? "motion" : undefined, "data-invalid": s.error ? "" : undefined }),
    }),
    field: slot({
      attrs: (s) => ({ type: "url", "aria-label": "Web address", "aria-invalid": String(!!s.error), value: s.draft,
        autocomplete: "off", spellcheck: "false", placeholder: "Paste a link" }),
      on: {
        input: (e, { api }) => api.edit((e.target as HTMLInputElement).value),
        keydown: (e, { api }) => { if (e.key === "Enter") { e.preventDefault(); api.replay() } },
      },
    }),
    canvas: slot({ bind: (el, { api }) => api.mount(el as HTMLCanvasElement) }),
    copy: slot({
      attrs: (s) => ({ type: "button", "aria-label": "Copy QR image", disabled: s.error ? "" : undefined }),
      press: ({ api }) => api.copy(),
    }),
    save: slot({
      attrs: (s) => ({ type: "button", disabled: s.error ? "" : undefined }),
      press: ({ api }) => api.save(),
    }),
  }),
  agent: { actions: ["replay", "copy", "save"] },
})
