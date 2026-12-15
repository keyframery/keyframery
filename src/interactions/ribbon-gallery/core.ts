import { bindDrag, definePrimitive, dragThreshold } from "@ui-sdk/core"
import { motion } from "../engine"

// Imagery from USGS EROS, Earth As Art 4 and 6. Replace these eight records
// with any collection of equal-aspect photographs.
export const images = [
  { title: "Milford Lake", place: "Kansas", src: "/demo/atlas/study-algae.webp" },
  { title: "Cloud Shadows", place: "Egypt", src: "/demo/atlas/eerie-cloud-shadows.webp" },
  { title: "Jebel Kissu", place: "Sudan", src: "/demo/atlas/re-entry.webp" },
  { title: "Whitefish Lake", place: "Canada", src: "/demo/atlas/copper-and-blue.webp" },
  { title: "Yamato Mountains", place: "Antarctica", src: "/demo/atlas/blue-ice.webp" },
  { title: "Fault Lines", place: "Western China", src: "/demo/atlas/faults.webp" },
  { title: "Suwannee River", place: "Florida", src: "/demo/atlas/luminescence.webp" },
  { title: "Slessor Glacier", place: "Antarctica", src: "/demo/atlas/slessor-glacier.webp" },
]

const wrap = (x: number) => ((x % images.length) + images.length) % images.length
const bounded = (x: number, n = 1) => Math.max(-n, Math.min(x, n))
const idle = { drag: "", lift: 0 }
type State = { position: number; pin: number; lift: number; drag: string }

function caption({ position, pin, lift }: State) {
  const index = wrap(Math.round(position))
  return {
    ...images[index],
    pair: pin >= 0 ? images[pin].title : "",
    count: String(index + 1).padStart(2, "0") + " / " + String(images.length).padStart(2, "0"),
    label: pin >= 0 ? "Release" : lift > .61 ? "Let go" : "Compare",
  }
}

const pitch = (width: number) => Math.min(360, width * (width < 500 ? .64 : .41))

function setting(el: HTMLElement, attr: string, fallback: number, max: number) {
  const value = Number(el.closest("[" + attr + "]")?.getAttribute(attr) || fallback)
  return Number.isFinite(value) ? Math.max(0, Math.min(value, max)) : fallback
}

// These EROS sheets include a metadata border. Show the picture window while
// preserving the entire original sheet in the downloadable example.
function area(photo: HTMLImageElement) {
  return photo.naturalWidth === 464 && photo.naturalHeight === 500
    ? { x: 19, y: 29, width: 425, height: 425 }
    : { x: 0, y: 0, width: photo.naturalWidth, height: photo.naturalHeight }
}

// Project narrow strips of the actual image onto one continuous curved surface.
// Both adjacent photographs sample the same edge, even during a direction change.
function paint(canvas: HTMLCanvasElement, store: { get: () => State; set: (state: Partial<State>) => void; subscribe: (fn: () => void) => () => void }) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const photo = canvas.closest("[data-kf-ribbon-photo]")?.getAttribute("data-kf-ribbon-photo")
  const first = Math.max(0, images.findIndex((image) => image.title === photo))
  const compare = canvas.closest('[data-kf-ribbon-compare="true"]')
  const curvature = setting(canvas, "data-kf-ribbon-curve", 100, 120) / 100
  const gap = setting(canvas, "data-kf-ribbon-gap", 5, 20)
  if (first || compare) store.set({ position: compare ? first + 1 : first, pin: compare ? first : -1 })
  const state = store.get()
  let position = state.position, speed = 0, bend = 0
  let split = state.pin < 0 ? 0 : 1, held = state.pin, grip = 0
  let frame = 0, last = 0, width = 0, height = 0, pace = 1
  let cursor = 0, target = 0, disposed = false
  const photos = images.map(({ src }) => {
    const image = new Image()
    image.onload = wake
    image.src = src
    return image
  })

  function render() {
    if (!ctx || !width) return
    const h = height, w = width
    const gutter = Math.min(gap, w / 8)
    const seam = split * w * .5
    const scale = Math.min(pitch(w), h * 1.02)
    const span = scale + split * ((w - 3 * gutter) * .5 - scale)
    const center = w * .5 + w * .25 * split
    const length = Math.min(h * .784, Math.max(.62 * h, scale * 1.04))
    const dpr = canvas.width / w
    const curve = (1 - split) * curvature
    const isPulling = grip > 0 && split < .01
    ctx.clearRect(0, 0, w, h)
    if (seam > 0 && held >= 0) {
      // During the handoff, the reference slides out from the same moving plane.
      const pinned = photos[held]
      const tileWidth = w / 2 - 1.5 * gutter
      const x = seam - w / 2 + gutter
      const y = (h - length) / 2
      if (pinned.naturalWidth) {
        const { x: ix, y: iy, width: iw, height: ih } = area(pinned)
        const zoom = Math.max(tileWidth / iw, length / ih)
        const sw = tileWidth / zoom, sh = length / zoom
        ctx.drawImage(pinned, ix + (iw - sw) / 2, iy + (ih - sh) / 2, sw, sh, x, y, tileWidth, length)
      }
    }
    ctx.save()
    ctx.beginPath()
    ctx.rect(seam + (split > .98 ? gutter * .5 : 0), 0, w - seam, h)
    ctx.clip()
    const edge = (v: number) => {
      const f = Math.min(1, Math.abs(v))
      const wave = Math.sin((v - bend * .5) * 2.45)
      const dx = (v * .835 + Math.sin(v * 2.55) * .12) * curve + v * (1 - curve)
      const size = length * (1 - curve * (.154 * (1 - Math.cos(v * 2.5)) + .062 * f))
      const drop = curve * (h * (.108 + bend * .038) * wave + bend * .08 * h * Math.cos(v * 3))
      const centerY = h * .5 + drop
      const taper = curve * f * .017 * h
      return { x: center + span * dx, y: centerY - size / 2 + taper, h: size }
    }

    const nearest = Math.round(position)
    for (let slide = nearest - 3; slide <= nearest + 3; slide++) {
      const distance = slide - position
      const photo = photos[wrap(slide)]
      if (!photo.naturalWidth || !photo.naturalHeight) continue
      const isLifted = isPulling && slide === nearest
      const sides = Math.ceil(span * dpr / 1.75)
      const origin = distance - .5 + gutter / (2 * span)
      const step = (1 - gutter / span) / sides
      if (edge(origin + 1).x < seam - 1 || edge(origin).x > w) continue
      const { x: ix, y: iy, width: iw, height: ih } = area(photo)
      const zoom = Math.max((span - gutter) / iw, length / ih)
      const sw = (span - gutter) / zoom, sh = length / zoom
      const sx = ix + (iw - sw) / 2, sy = iy + (ih - sh) / 2
      const a = edge(origin), b = edge(origin + sides * step)
      const gloss = ctx.createLinearGradient(a.x, 0, b.x, 0)
      const glare = .48 + Math.sin(distance * 2.3 + cursor * .57) * .38
      gloss.addColorStop(0, "rgba(255,255,255,.08)")
      gloss.addColorStop(glare, "rgba(255,255,255,.015)")
      gloss.addColorStop(1, "rgba(0,0,0,.18)")
      let left = a
      for (let i = 0; i < sides; i++) {
        const right = edge(origin + (i + 1) * step)
        const x = Math.round(left.x * dpr) / dpr, dx = Math.round(right.x * dpr) / dpr - x
        const drop = isLifted ? grip * (h * .23 + 12 * (i / sides - .5)) : 0
        const y = left.y + drop
        const column = sw / sides
        if (x + dx > seam && x < w && dx > 0) {
          // Shade whole physical pixels once, without darkening shared edges.
          ctx.drawImage(photo, sx + column * i, sy, column, sh, x, y, dx, left.h)
          if (curve > .002) {
            ctx.fillStyle = "#070812"
            ctx.globalAlpha = (1 - Math.cos((origin + step * i) * 2.62)) * .178 * curve
            ctx.fillRect(x, y, dx, left.h)
            ctx.globalAlpha = Math.min(curve, 1)
            ctx.fillStyle = gloss
            ctx.fillRect(x, y, dx, left.h)
            ctx.globalAlpha = 1
          }
        }
        left = right
      }
    }
    ctx.restore()
  }

  function tick(now: number) {
    frame = 0
    const s = store.get()
    const dt = Math.min(.033, Math.max(.001, (now - (last || now - 16)) / 1000 / pace))
    last = now
    const goal = s.pin < 0 ? 0 : 1
    if (s.pin >= 0) held = s.pin
    if (s.drag === "slide" || reduced.matches) {
      bend = reduced.matches ? 0 : bounded((s.position - position) / dt * .095)
      position = s.position
      speed = 0
    } else if (motion && !s.drag) {
      bend += (bounded(speed * .092) - bend) * (1 - Math.exp(-16 * dt))
    } else {
      // Keep momentum when a second navigation arrives during spring settling.
      const error = position - s.position
      const rate = 12
      const falloff = Math.exp(-rate * dt)
      const kick = speed + rate * error
      position = s.position + (error + kick * dt) * falloff
      speed = (speed - rate * kick * dt) * falloff
      bend += (bounded(speed * .096) - bend) * (1 - Math.exp(-16 * dt))
    }
    const mix = reduced.matches ? 1 : 1 - Math.exp(-11 * dt)
    if (!motion || reduced.matches || s.drag) split += (goal - split) * mix
    grip += (s.lift - grip) * (s.drag ? 1 : mix)
    cursor += (target - cursor) * mix
    const unsettled = Math.abs(position - s.position) + Math.abs(speed) * .05 + Math.abs(split - goal)
      + Math.abs(grip - s.lift) + Math.abs(cursor - target) + Math.abs(bend) > .001
    if (!unsettled) {
      position = s.position
      speed = bend = last = 0
      split = goal
      grip = s.lift
    }
    render()
    if (unsettled) wake()
  }

  function wake() {
    if (!disposed && !frame) {
      if (!last) pace = Math.max(.6, parseFloat(getComputedStyle(canvas).getPropertyValue("--kf-speed")) || 1)
      frame = requestAnimationFrame(tick)
    }
  }

  function pointer(e: PointerEvent) {
    if (reduced.matches) return
    target = 2 * (e.clientX - canvas.getBoundingClientRect().left) / width - 1
    wake()
  }
  function measure() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const density = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    ctx?.setTransform(density, 0, 0, density, 0, 0)
    wake()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(canvas)
  canvas.addEventListener("pointermove", pointer)
  // A release can redirect a moving strip. Begin the next projection at
  // its last rendered position and morph the split in the same timeline.
  let cancel: (() => void) | undefined
  const unsubscribe = store.subscribe(() => {
    cancel?.()
    const s = store.get()
    if (motion && !s.drag && !reduced.matches) {
      const from = position, before = split, to = s.position, goal = s.pin < 0 ? 0 : 1
      let time = performance.now()
      cancel = motion(canvas, 600, (t) => {
        const x = from + (to - from) * t, now = performance.now()
        speed = (x - position) * 1000 / Math.max(8, now - time)
        time = now
        position = x
        split = Math.min(1, Math.max(0, before + (goal - before) * t))
        wake()
      }, { complete: () => { position = to; split = goal; speed = 0; wake() } })
    }
    wake()
  })
  measure()
  return () => {
    disposed = true
    cancel?.()
    unsubscribe()
    observer.disconnect()
    canvas.removeEventListener("pointermove", pointer)
    cancelAnimationFrame(frame)
    for (const photo of photos) photo.onload = null
  }
}

export const ribbonGallery = definePrimitive({
  name: "ribbon-gallery",
  state: (): State => ({ position: 0, pin: -1, ...idle }),
  controlled: ["position", "pin"],
  api: (context) => {
    const { store } = context
    let stop: (() => void) | undefined
    context.onDestroy(() => stop?.())
    function set(position: number, pin = store.get().pin) {
      const next = Math.round(position)
      const direction = next < store.get().position ? -1 : 1
      const selected = wrap(next) === pin ? next + direction : next
      store.set({ position: selected, pin, ...idle })
      context.element("root")?.dispatchEvent(new CustomEvent("gallery-change", {
        bubbles: true, detail: { index: wrap(selected), pinned: pin < 0 ? null : pin },
      }))
    }
    function pin() {
      const { position, pin } = store.get()
      if (pin >= 0) set(position, -1)
      else set(position + 1, wrap(Math.round(position)))
    }
    return {
      step(direction: number) { set(store.get().position + direction) },
      pin,
      drag(e: PointerEvent, el: HTMLElement) {
        if (e.button !== 0 || !e.isPrimary) return
        const first = store.get()
        const unit = first.pin < 0 ? pitch(el.clientWidth) : el.clientWidth / 2
        const momentum = setting(el, "data-kf-ribbon-momentum", 100, 200) / 100
        let prev = e.clientX, time = performance.now(), velocity = 0
        stop?.()
        stop = bindDrag(el, e, {
          threshold: dragThreshold, cancelOnEscape: true,
          onMove: ({ x, y }) => {
            const dx = x - e.clientX, dy = y - e.clientY
            const drag = store.get().drag || (dy > Math.abs(dx) && first.pin < 0 ? "pull" : "slide")
            if (drag === "pull") store.set({ drag, lift: Math.max(0, bounded(dy / 112)) })
            else {
              const now = performance.now()
              velocity = .53 * velocity + .47 * (prev - x) / Math.max(1, now - time)
              prev = x
              time = now
              store.set({ drag, position: first.position - dx / unit })
            }
          },
          onEnd: (_e, canceled) => {
            stop = undefined
            const s = store.get()
            if (canceled || !s.drag) store.set(first)
            else if (s.drag === "pull") {
              if (s.lift > .61) pin()
              else store.set(first)
            } else {
              const glide = performance.now() - time < 96 ? bounded(velocity * 145 * momentum / unit, 1.6) : 0
              set(s.position + glide)
            }
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof caption>>({
      state: caption,
      attrs: (s) => ({ "data-kf-engine": motion ? "motion" : undefined, "data-comparing": s.pin >= 0 ? "" : undefined, "data-drag": s.drag || undefined }),
      // A child can bind before the framework attaches its ancestors.
      bind: (el, { store }) => paint(el.querySelector<HTMLCanvasElement>(".rg-belt")!, store),
    }),
    belt: slot({
      role: "slider", focus: "tab-stop", keys: ["ArrowLeft", "ArrowRight", "Home", "End"],
      attrs: (s) => ({
        tabindex: "0", "aria-label": "Browse photographs", "aria-valuemin": "1", "aria-valuemax": String(images.length),
        "aria-valuenow": String(wrap(Math.round(s.position)) + 1), "aria-valuetext": caption(s).title + ", " + caption(s).place,
      }),
      on: {
        pointerdown: (e, { el, api }) => api.drag(e, el!),
        keydown: (e, { store, api }) => {
          const index = wrap(Math.round(store.get().position))
          const by: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, Home: -index, End: images.length - index - 1 }
          if (by[e.key] !== undefined) { e.preventDefault(); api.step(by[e.key]) }
        },
      },
    }),
    arrow: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (_, { key }) => ({ type: "button", "aria-label": key === "prev" ? "Previous photograph" : "Next photograph" }),
      press: ({ key, api }) => api.step(key === "prev" ? -1 : 1),
    }),
    compare: slot({
      attrs: (s) => ({ type: "button", "aria-pressed": String(s.pin >= 0) }),
      press: ({ api }) => api.pin(),
    }),
  }),
  agent: { actions: ["step", "pin"] },
})
