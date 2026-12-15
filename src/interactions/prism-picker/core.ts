import { bindDrag, css, definePrimitive } from "@ui-sdk/core"
import { motion } from "../engine"

type Point = { x: number; y: number; color: string; light: number }
type State = { ink: Point; paper: Point; grip: string; notice: string; custom: boolean; format: "CSS" | "CSS variables" | "JSON" }
type Key = "ink" | "paper"
const start = {
  ink: { x: .245, y: .36, color: "#2222aa", light: .03 },
  paper: { x: .74, y: .69, color: "#ffc2a1", light: .68 },
}
const clamp = (v: number) => Math.max(0, Math.min(1, v))

// A deterministic, woven colour field. Every sample (including an uploaded
// photograph) comes from the same sRGB canvas as the two magnifiers.
function weave(ctx: CanvasRenderingContext2D, artwork: string) {
  const { width, height } = ctx.canvas
  const pixels = ctx.createImageData(width, height)
  const stops = artwork === "Coast" ? [
    [6, 15, 34], [7, 41, 68], [17, 78, 123], [5, 107, 139], [21, 140, 150],
    [107, 195, 181], [193, 229, 189], [239, 206, 159], [253, 224, 176], [255, 248, 230],
  ] : artwork === "Orchid" ? [
    [35, 5, 37], [76, 15, 53], [166, 18, 93], [236, 57, 106], [249, 144, 154],
    [237, 175, 232], [159, 104, 213], [140, 141, 241], [194, 218, 248], [250, 242, 247],
  ] : artwork === "Graphite" ? Array.from({ length: 10 }, (_, i) => [i * 27, i * 27, i * 27]) : [
    [4, 8, 32], [11, 22, 93], [33, 41, 228], [82, 36, 250],
    [142, 78, 245], [255, 124, 169], [253, 72, 44], [255, 144, 24],
    [255, 236, 101], [253, 250, 214],
  ]
  let seed = 267
  for (let j = 0, offset = 0; j < height; j++) {
    const y = j / height
    for (let i = 0; i < width; i++, offset += 4) {
      const x = i / width
      const twist = 1.15 * Math.sin(x * 5.9 - y * 3.1 + .9) + .35 * Math.cos(y * 5 + x * 2)
      const contour = x * .69 + .36 * y - .17 * twist + .082 * Math.sin(y * 7.7 + x * 4.1 + twist)
      const curl = Math.sin(16.5 * contour - 2 * twist)
      const t = clamp(contour + .095 * curl - .04)
      const k = Math.min(8.9999, t * 9), a = Math.floor(k), f = k - a
      const line = Math.cos(contour * 245 + twist * 32 + curl * 5)
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const grain = ((seed >>> 20) / 4096 - .5) * 13
      const reflection = Math.pow((line + 1) * .5, 9) * (14 + t * 25) + 25 * Math.pow((curl + 1) * .5, 12)
      for (let n = 0; n < 3; n++) {
        pixels.data[offset + n] = (stops[a][n] * (1 - f) + stops[a + 1][n] * f) * (.95 + line * .047) + grain + reflection
      }
      pixels.data[offset + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
}

function pixel(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): Point {
  const px = Math.round(clamp(x) * (ctx.canvas.width - 1))
  const py = Math.round(clamp(y) * (ctx.canvas.height - 1))
  // Average only pixels inside the image when the lens reaches an edge.
  const left = Math.max(0, px - radius), top = Math.max(0, py - radius)
  const w = Math.min(ctx.canvas.width, px + radius + 1) - left
  const h = Math.min(ctx.canvas.height, py + radius + 1) - top
  const { data } = ctx.getImageData(left, top, w, h)
  const channels = [0, 1, 2].map((channel) => {
    let sum = 0
    for (let i = channel; i < data.length; i += 4) sum += data[i]
    return Math.round(sum / (w * h))
  })
  const color = "#" + channels.map((v) => v.toString(16).padStart(2, "0")).join("")
  const [red, green, blue] = channels.map((value) => {
    const v = value / 255
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
  })
  return { x: clamp(x), y: clamp(y), color, light: .2126 * red + .7152 * green + .0722 * blue }
}

function details({ ink, paper, notice, format }: State) {
  const ratio = (Math.max(ink.light, paper.light) + .05) / (Math.min(ink.light, paper.light) + .05)
  const quality = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "Low"
  return {
    fg: ink.color.toUpperCase(), bg: paper.color.toUpperCase(),
    score: (Math.floor(ratio * 100) / 100).toFixed(2) + ":1", grade: quality, notice,
    copyLabel: format === "CSS variables" ? "Copy vars" : "Copy " + format,
    sample: format === "JSON" ? JSON.stringify({ color: ink.color, backgroundColor: paper.color }, null, 2)
      : format === "CSS variables" ? "--ink: " + ink.color + ";\n--paper: " + paper.color + ";"
      : "color: " + ink.color + ";\nbackground-color: " + paper.color + ";",
  }
}

export const prismPicker = definePrimitive({
  name: "prism-picker",
  state: (): State => ({ ...start, grip: "", notice: "", custom: false, format: "CSS" }),
  controlled: ["ink", "paper"],
  api: (context) => {
    const { store } = context
    let surface: CanvasRenderingContext2D | null = null
    let artwork = "Spectrum", zoom = 1, radius = 0
    let stop: (() => void) | undefined
    let current = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let exchange: (() => void) | undefined
    function settle() {
      exchange?.()
      exchange = undefined
      for (const key of ["ink", "paper"]) {
        const node = context.element("pipette", key)
        node?.style.removeProperty("transform")
      }
      context.element("veil")?.style.removeProperty("clip-path")
    }
    context.onDestroy(() => { stop?.(); exchange?.(); clearTimeout(timer); current++; surface = null })

    function lenses(points: Pick<State, Key> = store.get()) {
      if (!surface) return
      for (const key of ["ink", "paper"] as const) {
        const node = context.element("lens", key) as HTMLCanvasElement | undefined
        const ctx = node?.getContext("2d")
        if (!ctx || !node) continue
        const p = points[key]
        const { canvas } = surface
        const d = node.width
        const size = canvas.width * .052 / zoom
        ctx.fillStyle = p.color
        ctx.fillRect(0, 0, d, d)
        ctx.drawImage(canvas, p.x * canvas.width - size / 2, p.y * canvas.height - size / 2, size, size, 0, 0, d, d)
      }
    }
    function resample(custom: boolean) {
      if (!surface) return
      settle()
      const { canvas } = surface
      canvas.style.width = Math.min(566, 318 * canvas.width / canvas.height) + "px"
      const { ink, paper } = store.get()
      store.set({ ink: pixel(surface, ink.x, ink.y, radius), paper: pixel(surface, paper.x, paper.y, radius), custom, notice: "" })
      lenses()
    }
    function move(key: Key, x: number, y: number) {
      if (!surface) return
      settle()
      const point = pixel(surface, x, y, radius)
      store.set(key === "ink" ? { ink: point, notice: "" } : { paper: point, notice: "" })
      lenses()
    }
    function announce(notice: string) {
      clearTimeout(timer)
      store.set({ notice })
      timer = setTimeout(() => store.set({ notice: "" }), 2100)
    }
    function reset() {
      current++
      if (!surface) return
      surface.canvas.width = 960
      surface.canvas.height = 540
      weave(surface, artwork)
      resample(false)
    }
    return {
      reset,
      mount(canvas: HTMLCanvasElement) {
        const read = (name: string) => canvas.closest("[" + name + "]")?.getAttribute(name)
        artwork = read("data-kf-prism-artwork") || "Spectrum"
        const format = read("data-kf-prism-copy")
        if (format === "CSS variables" || format === "JSON") store.set({ format })
        const area = read("data-kf-prism-sample")
        radius = area === "9 × 9" ? 4 : area === "5 × 5" ? 2 : area === "3 × 3" ? 1 : 0
        const amount = Number(read("data-kf-prism-zoom"))
        zoom = Number.isFinite(amount) && amount > 0 ? Math.min(3, Math.max(.5, amount)) : 1
        surface = canvas.getContext("2d", { willReadFrequently: true })
        reset()
      },
      lenses,
      async load(file?: File) {
        if (!file || !surface) return
        const revision = ++current
        try {
          const img = await createImageBitmap(file)
          try {
            if (!surface || revision !== current) return
            const scale = Math.min(1, 1800 / Math.max(img.width, img.height))
            const canvas = surface.canvas
            canvas.width = Math.max(1, Math.round(img.width * scale))
            canvas.height = Math.max(1, Math.round(img.height * scale))
            surface.fillStyle = "white"
            surface.fillRect(0, 0, canvas.width, canvas.height)
            surface.drawImage(img, 0, 0, canvas.width, canvas.height)
            resample(true)
          } finally { img.close() }
        } catch {
          if (revision === current) announce("Choose a readable image")
        }
      },
      swap() {
        const { ink, paper } = store.get()
        settle()
        const veil = context.element("veil")
        if (veil && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const speed = Number(getComputedStyle(veil).getPropertyValue("--kf-speed")) || 1
          veil.style.color = ink.color
          veil.style.background = paper.color
          if (motion && surface) {
            const box = surface.canvas.getBoundingClientRect()
            const a = context.element("pipette", "ink"), b = context.element("pipette", "paper")
            const dx = (ink.x - paper.x) * box.width, dy = (ink.y - paper.y) * box.height
            const length = Math.max(1, Math.hypot(dx, dy))
            const radius = Math.min(52, length * .24)
            const offset = (t: number) => {
              const arc = Math.sin(t * Math.PI) * radius / length
              const x = (1 - t) * dx - arc * dy, y = (1 - t) * dy + arc * dx
              if (a) a.style.transform = "translate(" + x + "px," + y + "px)"
              if (b) b.style.transform = "translate(" + -x + "px," + -y + "px)"
              veil.style.clipPath = "circle(" + Math.max(0, (1 - t) * 120) + "% at 0 50%)"
              lenses({
                ink: { ...paper, x: paper.x + x / box.width, y: paper.y + y / box.height },
                paper: { ...ink, x: ink.x - x / box.width, y: ink.y - y / box.height },
              })
            }
            offset(0)
            exchange = motion(veil, 530, offset, { complete: () => { settle(); lenses() } })
          } else {
            veil.animate([{ clipPath: "circle(120% at 0 50%)" }, { clipPath: "circle(0% at 0 50%)" }],
              { duration: 490 * speed, easing: "cubic-bezier(.22,1,.36,1)" })
          }
        }
        store.set({ ink: paper, paper: ink, notice: "" })
        lenses()
      },
      place(e: PointerEvent) {
        if (!surface || e.button !== 0 || !e.isPrimary) return
        const rect = surface.canvas.getBoundingClientRect()
        const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height
        const { ink, paper } = store.get()
        const distance = (p: Point) => Math.hypot((p.x - x) * rect.width, (p.y - y) * rect.height)
        move(distance(ink) < distance(paper) ? "ink" : "paper", x, y)
      },
      drag(e: PointerEvent, el: HTMLElement, key: Key) {
        if (e.button !== 0 || !e.isPrimary || !surface || store.get().grip) return
        const p = store.get()[key]
        const rect = surface.canvas.getBoundingClientRect()
        store.set({ grip: key })
        stop = bindDrag(el, e, {
          cancelOnEscape: true,
          onMove: ({ x, y }) => move(key, p.x + (x - e.clientX) / rect.width, p.y + (y - e.clientY) / rect.height),
          onEnd: (_event, canceled) => {
            if (canceled) move(key, p.x, p.y)
            store.set({ grip: "" })
            stop = undefined
          },
        })
      },
      nudge(e: KeyboardEvent, key: Key) {
        const point = store.get()[key]
        const step = e.shiftKey ? .05 : .005
        const delta: Record<string, [number, number]> = {
          ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0],
        }
        if (delta[e.key]) {
          e.preventDefault()
          const [x, y] = delta[e.key]
          move(key, point.x + x, point.y + y)
        }
      },
      async copy() {
        const result = details(store.get())
        try {
          await navigator.clipboard.writeText(result.sample)
          announce(store.get().format + " copied")
        } catch { announce("Clipboard unavailable") }
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof details>>({
      state: details,
      // Vue binds the child canvas before attaching the configured wrapper.
      bind: (el, { api }) => api.mount(el.querySelector<HTMLCanvasElement>(".pr-art")!),
      attrs: (s) => ({
        style: css({ "--pr-ink": s.ink.color, "--pr-paper": s.paper.color }),
        "data-kf-engine": motion ? "motion" : undefined,
        "data-grip": s.grip || undefined, "data-custom": s.custom ? "" : undefined,
      }),
    }),
    art: slot({
      on: { pointerdown: (e, { api }) => api.place(e) },
    }),
    pipette: slot<{ value: string }>({
      props: { value: "key" },
      role: "slider", focus: "tab-stop", keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
      attrs: (s, { key }) => {
        const p = s[key as Key]
        return {
          tabindex: "0", "data-kind": key,
          "aria-label": key === "ink" ? "Text colour" : "Background colour",
          "aria-description": "Use the arrow keys to move in two directions.",
          "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(p.x * 100)),
          "aria-valuetext": p.color + " at " + Math.round(p.x * 100) + "% across and " + Math.round(p.y * 100) + "% down",
          "data-held": s.grip === key ? "" : undefined,
          style: css({ "--pr-x": p.x * 100 + "%", "--pr-y": p.y * 100 + "%", "--pr-sample": p.color }),
        }
      },
      on: {
        pointerdown: (e, { el, api, key }) => api.drag(e, el!, key as Key),
        keydown: (e, { api, key }) => api.nudge(e, key as Key),
      },
    }),
    lens: slot<{ value: string }>({
      props: { value: "key" },
      bind: (el, { api }) => {
        const lens = el as HTMLCanvasElement
        lens.width = lens.height = 140
        api.lenses()
      },
    }),
    veil: slot({}),
    swap: slot({ attrs: () => ({ type: "button", "aria-label": "Swap text and background" }), press: ({ api }) => api.swap() }),
    copy: slot({ attrs: (s) => ({ type: "button", "aria-label": "Copy " + s.format }), press: ({ api }) => api.copy() }),
    choose: slot({
      attrs: () => ({ type: "button", "aria-label": "Choose a local image" }),
      press: ({ el }) => el?.parentElement?.querySelector("input")?.click(),
    }),
    upload: slot({
      attrs: () => ({ type: "file", accept: "image/*", hidden: "" }),
      on: { change: (_, { api, el }) => {
        const input = el as HTMLInputElement
        void api.load(input.files?.[0])
        input.value = ""
      } },
    }),
    reset: slot({ attrs: () => ({ type: "button", "aria-label": "Restore artwork" }), press: ({ api }) => api.reset() }),
  }),
  agent: { actions: ["swap", "reset"] },
})
