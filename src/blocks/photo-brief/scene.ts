import { bindDrag } from "@ui-sdk/core"

type Drive = (el: Element, ms: number, update: (progress: number) => void,
  options: { ease: "linear"; exact: true; delay: number; complete: () => void }) => () => void
type Pose = { x: number; y: number; scale: number; angle: number }
type Print = {
  el: HTMLButtonElement
  id: string
  pose: Pose
  target: Pose
  place: string
  layer: number
  stop?: () => void
}

const rad = Math.PI / 180
// A thumb fan uses one pivot. Move it below the photographs to expose more of each print.
// https://cardistry.selectacard.com/thumb-fan.html
export function fan(index: number, count: number, width: number, height: number, rtl: boolean): Pose {
  const small = width <= 560, step = (small ? 8.5 : 7)
  const gap = Math.min(small ? .205 : .209, (small ? .492 : .624) / Math.max(count - 1, 1))
  const radius = width * gap / Math.sin(step * rad)
  const angle = (index - (count - 1) / 2) * step * (rtl ? -1 : 1)
  return {
    x: width / 2 + radius * Math.sin(angle * rad),
    y: height * .46 + radius * (1 - Math.cos(angle * rad)),
    scale: Math.min(count === 1 ? 1.12 : 1, 5 / count), angle,
  }
}

function draw(print: Print, pose: Pose) {
  print.pose = pose
  const { x, y, angle, scale } = pose
  print.el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}deg) scale(${scale})`
}

// The same interruptible path is sampled by both clocks. Keep the live pose on cancel.
function fly(p: Print, to: Pose, drive: Drive | undefined, duration: number, delay = 0, arc = 0) {
  p.stop?.()
  const from = p.pose
  function finish() {
    p.stop = undefined
    draw(p, to)
    p.el.style.zIndex = String(p.layer)
    p.el.style.visibility = p.place === "stack" ? "hidden" : "visible"
  }
  if (duration <= 0) return finish()
  p.el.style.visibility = "visible"
  const update = (t: number) => {
    const k = 1 - (1 - t) ** 3 * (1 + 2.25 * t)
    const mid = Math.sin(k * Math.PI)
    draw(p, {
      x: from.x + (to.x - from.x) * k,
      y: from.y + (to.y - from.y) * k - arc * mid,
      angle: from.angle + (to.angle - from.angle) * k + mid * Math.sign(to.x - from.x) * Math.min(8, arc * .18),
      scale: from.scale + (to.scale - from.scale) * k + mid * Math.min(.06, arc / 900),
    })
  }
  if (drive) {
    p.stop = drive(p.el, duration, update, { ease: "linear", exact: true, delay, complete: finish })
  } else {
    const start = performance.now() + delay
    let frame = requestAnimationFrame(tick)
    function tick(time: number) {
      const t = (time - start) / duration
      if (t >= 1) return finish()
      if (t >= 0) update(t)
      frame = requestAnimationFrame(tick)
    }
    p.stop = () => cancelAnimationFrame(frame)
  }
}

export function mountPrints(root: HTMLElement, drive: Drive | undefined, pick: (id: string) => void,
  move: (id: string, index: number, focus: boolean) => void) {
  const stage = root.querySelector<HTMLElement>(".pb-stage")!
  const prints = root.querySelector<HTMLElement>(".pb-prints")!
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  const cards = new Map<string, Print>(), origins = new Map<string, Pose>()
  const ghost = new Image()
  ghost.alt = ""
  const wires = new AbortController()
  let width = 0, height = 0, zoom = 1, speed = 1, flourish = 1, frame = 0
  let review = false, rtl = false, series = "", active: Print | undefined, drag: Print | undefined
  let order: string[] = [], target = -1, stopDrag: (() => void) | undefined
  let slots: HTMLElement[] = []

  function point(el: Element, box: DOMRect, sheet: number): Pose {
    const r = el.getBoundingClientRect()
    return { x: (r.x - box.x + r.width / 2) / zoom, y: (r.y - box.y + r.height / 2) / zoom,
      scale: r.width / zoom / sheet, angle: rtl ? -7 : 7 }
  }
  function arrange(instant = false) {
    const box = stage.getBoundingClientRect()
    const buttons = [...prints.querySelectorAll<HTMLButtonElement>(".pb-print")]
    if (!box.width || !buttons.length) return
    const initial = !width
    width = stage.offsetWidth
    height = stage.offsetHeight
    zoom = box.width / width
    const sheet = buttons[0].offsetWidth
    const style = getComputedStyle(root)
    speed = reduce.matches ? 0 : parseFloat(style.getPropertyValue("--kf-speed")) || 1
    const token = parseFloat(style.getPropertyValue("--kf-flourish"))
    flourish = Number.isFinite(token) ? token : 1
    const previousReview = review, previousSeries = series
    review = root.hasAttribute("data-review")
    rtl = root.dir === "rtl"
    series = root.querySelector<HTMLElement>('.pb-series[aria-pressed="true"]')?.dataset.series ?? ""
    const switching = previousSeries !== series && !initial
    slots = [...root.querySelectorAll<HTMLElement>(".pb-tray i")]
    if (!review) {
      for (const tab of root.querySelectorAll<HTMLElement>(".pb-series")) {
        origins.set(tab.dataset.series!, point(tab.querySelector(".pb-stack")!, box, sheet))
      }
    }
    const wells = slots.map(slot => point(slot, box, sheet))
    // Keep one coordinate system even when the header changes height for review.
    const offset = stage.offsetTop
    const previousTop = parseFloat(prints.style.top) || offset
    prints.style.top = offset + "px"
    const next = buttons.filter(b => b.dataset.place === "fan").map(b => b.dataset.photo!)
    const frontIndex = review ? next.indexOf(prints.querySelector<HTMLElement>('[aria-pressed="true"]')?.dataset.photo ?? "") : (next.length - 1) / 2
    order = next
    ghost.remove()
    active = undefined
    let slot = 0
    for (const el of buttons) {
      const id = el.dataset.photo!, place = el.dataset.place!, i = next.indexOf(id)
      const source = origins.get(el.dataset.group!) ?? { x: width / 2, y: 0, scale: .1, angle: 0 }
      let p = cards.get(id)
      if (!p) {
        p = { el, id, place: "stack", pose: source, target: source, layer: 0 }
        cards.set(id, p)
      }
      p.el = el
      el.removeAttribute("data-hover")
      const was = p.place
      p.place = place
      const selected = review && el.getAttribute("aria-pressed") === "true"
      const to = place === "fan" ? fan(i, next.length, width, height, rtl)
        : place === "slot" ? { ...wells[slot], scale: wells[slot].scale * .95, angle: [-6,4,-3,6,-5][slot++] } : source
      const front = -Math.abs(i - frontIndex)
      p.layer = place === "stack" ? 2 : place === "slot" ? 40 : selected ? 50 : 25 + Math.round(front * 2)
      if (selected) { to.y -= width * .025; to.angle *= .65 }
      p.target = to
      if (was === "stack" && !p.stop) p.pose = source
      else p.pose = { ...p.pose, y: p.pose.y + previousTop - offset }
      const opening = initial && place === "fan"
      if (opening) p.pose = { ...to, x: width / 2 + (to.x - width / 2) * .48, y: to.y + width * .02, angle: to.angle * .75 + 3, scale: to.scale * .96 }
      const arriving = was === "stack" && place === "fan"
      const duration = was === place ? place === "stack" ? 0 : review ? 220 : 410
        : place === "stack" ? 345 : opening ? 840 * flourish : arriving ? 620 : 540
      const delay = arriving ? (switching ? 130 : 0) + 48 * i * flourish : review && !previousReview && i >= 0 ? i * 50 * flourish : 0
      el.style.zIndex = String(place === "slot" && was === "fan" ? 70 : p.layer)
      draw(p, p.pose)
      fly(p, to, drive, instant ? 0 : duration * speed, delay * speed, width * (was === place ? 0 : opening ? .022 : arriving ? .063 : .037))
    }
  }
  function schedule() {
    if (frame) return
    frame = requestAnimationFrame(() => { frame = 0; arrange() })
  }
  function resize() {
    if (!width || frame || drag) return
    if (width !== stage.offsetWidth || height !== stage.offsetHeight || stage.offsetTop !== parseFloat(prints.style.top)) arrange(true)
  }
  const changes = new MutationObserver(schedule)
  changes.observe(prints, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-place", "aria-pressed"] })
  changes.observe(root, { attributes: true, attributeFilter: ["dir", "data-review"] })
  const sizes = new ResizeObserver(resize)
  sizes.observe(stage)
  sizes.observe(root)
  const options = { signal: wires.signal }
  reduce.addEventListener("change", () => arrange(true), options)
  root.addEventListener("error", e => {
    if (e.target instanceof HTMLImageElement) e.target.hidden = true
  }, { ...options, capture: true })
  for (const img of root.querySelectorAll("img")) if (img.complete && !img.naturalWidth) img.hidden = true

  function card(e: PointerEvent) {
    const button = (e.target as Element).closest<HTMLButtonElement>(".pb-print")
    return button && !button.disabled ? cards.get(button.dataset.photo!) : undefined
  }
  function clear() {
    ghost.remove()
    if (!active) return
    active.el.removeAttribute("data-hover")
    active.el.style.zIndex = String(active.layer)
    fly(active, active.target, drive, 240 * speed)
    active = undefined
  }
  prints.addEventListener("pointermove", e => {
    if (drag || review || e.pointerType !== "mouse" || e.buttons) return
    const p = card(e)
    if (!p || p.place !== "fan") return
    if (p !== active) {
      clear()
      active = p
      p.el.dataset.hover = ""
      p.el.style.zIndex = "60"
      const t = p.target
      fly(p, { ...t, angle: t.angle * .54, y: t.y - width * .022, scale: t.scale * 1.07 }, drive, speed * 190)
      ghost.src = p.el.querySelector("img")!.src
      slots[prints.querySelectorAll('[data-place="slot"]').length]?.append(ghost)
    }
    const r = p.el.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2
    const angle = -p.pose.angle * rad, scale = zoom * p.pose.scale
    p.el.style.setProperty("--x", 50 + 100 * (dx * Math.cos(angle) - dy * Math.sin(angle)) / scale / p.el.offsetWidth + "%")
    p.el.style.setProperty("--y", 50 + 100 * (dx * Math.sin(angle) + dy * Math.cos(angle)) / scale / p.el.offsetHeight + "%")
  }, options)
  prints.addEventListener("pointerout", e => { if (!drag && active && !active.el.contains(e.relatedTarget as Node)) clear() }, options)

  prints.addEventListener("pointerdown", e => {
    const p = card(e)
    if (!p || p.place !== "fan" || !e.isPrimary || e.button !== 0 || drag) return
    const start = order.indexOf(p.id), from = p.pose
    const centres = order.map((_, i) => fan(i, order.length, width, height, rtl))
    stopDrag = bindDrag(p.el, e, {
      threshold: 6, cancelOnEscape: true,
      onStart() {
        drag = p
        target = start
        active = undefined
        p.stop?.()
        ghost.remove()
        p.el.removeAttribute("data-hover")
        p.el.style.zIndex = "80"
      },
      onMove({ x, y }) {
        const dx = (x - e.clientX) / zoom, dy = (y - e.clientY) / zoom
        draw(p, { x: from.x + dx, y: from.y + (review ? Math.max(-25, Math.min(25, dy)) - 10 : dy),
          scale: from.scale * 1.04, angle: from.angle * .75 + dx * .035 })
        if (!review) return
        const next = centres.reduce((best, c, n) => Math.abs(c.x - p.pose.x) < Math.abs(centres[best].x - p.pose.x) ? n : best, start)
        if (next === target) return
        target = next
        const draft = order.filter(id => id !== p.id)
        draft.splice(target, 0, p.id)
        draft.forEach((id, i) => {
          if (id !== p.id) fly(cards.get(id)!, centres[i], drive, speed * 220)
        })
      },
      onEnd(event, canceled) {
        stopDrag = undefined
        if (!drag) return
        drag = undefined
        if (!canceled && review) move(p.id, target, true)
        if (!canceled && !review && event.clientY >= stage.getBoundingClientRect().bottom - 18 * zoom) pick(p.id)
        schedule()
      },
    })
  }, options)
  schedule()
  return () => {
    stopDrag?.()
    wires.abort()
    sizes.disconnect()
    changes.disconnect()
    cancelAnimationFrame(frame)
    for (const p of cards.values()) p.stop?.()
    ghost.remove()
  }
}
