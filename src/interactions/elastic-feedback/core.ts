import { bindDrag, definePrimitive } from "@ui-sdk/core"
import { motion } from "../engine"

export const sentiments = ["Awful", "Poor", "Okay", "Good", "Great"]
export const priorities = ["Low", "Normal", "High"]

type Reaction = { rating: number; importance: number }
export type FeedbackChange = {
  action: "save" | "undo"
  value: Reaction | null
  previous: Reaction | null
}
type Feedback = Reaction & {
  saved: Reaction | null
  prior: Reaction | null
  dragging: boolean
  editing: boolean
  pointer: boolean
  sendOnRelease: boolean
}
const limit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const defaults = { rating: 3, importance: 1 }
const received = (s: Feedback) => !!s.saved && !s.editing && !s.dragging

// All drawing coordinates are in units of 1/100 of the fruit's radius.
// The little receipt and the full-size character use the very same drawing.
type Brush = CanvasRenderingContext2D
const cocoa = "#401c1c"
function oval(c: Brush, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, tilt = 0) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
  c.fill()
}
function stroke(c: Brush, d: string, fill: string | CanvasGradient, width: number) {
  c.lineWidth = width
  c.lineCap = "round"
  c.strokeStyle = fill
  c.stroke(new Path2D(d))
}
function shade(c: Brush, x: number, y: number, r: number, colors: string[]) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  colors.forEach((color, i) => light.addColorStop(i / (colors.length - 1), color))
  return light
}

// Bake the peel once. Fine dimples catch a warmer lower rim and a cool window reflection.
function peel(doc: Document) {
  const paper = doc.createElement("canvas")
  paper.width = paper.height = 480
  const c = paper.getContext("2d")!
  c.setTransform(2, 0, 0, 2, 240, 240)
  const skin = new Path2D("M0 -92C47 -105 100 -74 101 -2C103 56 62 93 3 93C-64 94 -104 53 -101 -3C-98 -63 -59 -106 0 -92Z")
  c.clip(skin)
  c.fillStyle = shade(c, -32, -55, 167, ["#ffe99a", "#ffcf43", "#ffac20", "#ff8413", "#ee5a12", "#c64213"])
  c.fill(skin)
  c.strokeStyle = "#fff0ab55"
  c.lineWidth = 4
  c.stroke(skin)
  const bounce = shade(c, 0, 114, 91, ["#ffb342ac", "#ff772200"])
  oval(c, 0, 114, 91, 91, bounce)
  let seed = 382
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 1500; i++) {
    const x = random() * 206 - 103
    const y = random() * 195 - 98
    const radius = random() * 0.91 + 0.22
    oval(c, x, y + 0.84, radius, radius * 0.9, "#fff0b337")
    oval(c, x, y, radius, radius, "#bd50151d")
  }
  oval(c, -51, -61, 27, 9, "#fffbd669", -0.61)
  oval(c, -79, -33, 5, 4, "#fffbd67a", -0.6)
  stroke(c, "M63 -62Q84 -44 86 -24", "#ffe47468", 3)
  oval(c, 2, -84, 24, 8, shade(c, 1, -86, 22, ["#85460ba6", "#b56a1c00"]))
  return paper
}

function sprout(c: Brush, bend: number, strength: number) {
  c.save()
  c.translate(0, -84)
  c.rotate(bend)
  stroke(c, "M0 0Q-4 -12 1 -22", "#396126", 7.5)
  stroke(c, "M-1 0Q-4 -12 0 -22", "#80ac32", 2.2)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(0, side < 0 ? -12 : -15)
    c.scale(side < 0 ? -0.79 : 1, side < 0 ? 0.82 : 1)
    c.rotate((side === 1 ? -0.26 : 0.36) + bend * 0.7 + 0.067 * strength)
    c.fillStyle = shade(c, 37, -41, 57, ["#d8ed79", "#88c849", "#44932f", "#275924"])
    c.fill(new Path2D("M0 0Q3 -44 64 -28Q51 -9 42 -5Q22 7 0 0Z"))
    c.fillStyle = "#225d252d"
    c.fill(new Path2D("M0 0Q33 -20 64 -28Q38 10 0 0Z"))
    stroke(c, "M3 -1Q26 -17 51 -24", "#ddf49e70", 1.8)
    c.restore()
  }
  c.restore()
}

function expression(c: Brush, emotion: number, strength: number, lookX: number, lookY: number) {
  const joy = limit(emotion, 0, 1)
  const hurt = limit(-emotion, 0, 1)
  const squeeze = limit((joy - 0.55) / 0.45, 0, 1)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 39, -5)
    c.scale(side, 1)
    oval(c, 17, 23, 25, 20, shade(c, 17, 23, 23, ["#ff6742df", "#ff5e3a87", "#ff773300"]))
    const brow = -29 - (side < 0 ? 5 : 0) * (1 - Math.abs(emotion)) - joy * 5 - hurt * 5
    stroke(c, `M-8 ${brow - 6 * hurt}q8 ${-5 + 13 * hurt} 17 ${3 + 9 * hurt}`, "#77321a", 4.8)
    const shut = limit((squeeze - 0.52) / 0.44, 0, 1)
    if (shut > 0) {
      c.globalAlpha = shut
      stroke(c, "M-13 3Q-2 -16 13 2", cocoa, 7)
    }
    if (shut < 1) {
      c.globalAlpha = 1 - shut
      c.translate(lookX * side * 5.8, lookY * 4)
      const height = 17 + 3 * hurt - 11 * squeeze
      oval(c, 0, 0, 12.1, height + 2, "#ffdb695a")
      oval(c, 0, -1, 12.1, height, shade(c, -2, -7, 24, ["#291b1a", "#321816", "#713524"]))
      oval(c, -3.8 * side, -7.3, 4.6, 4.25, "#fffef1")
      oval(c, 5 * side, 1.8, 1.9, 1.8, "#ffeddaab")
      if (side === 1 && hurt > 0.62) {
        c.save()
        c.translate(5, height)
        c.scale((hurt - 0.62) / 0.38, (hurt - 0.62) / 0.38)
        c.fillStyle = shade(c, -3, 4, 20, ["#edffff", "#94d7f5", "#3d90ce"])
        c.fill(new Path2D("M0 -2C-1 4 -10 8 -10 15C-10 27 9 28 9 15Q8 8 0 -2Z"))
        oval(c, -4, 12, 2, 3, "#fff")
        c.restore()
      }
    }
    c.restore()
  }
  const half = 12 + 13 * joy + 4 * hurt + strength * 2
  const top = 21 + hurt * 10 - joy * 5
  const curve = 7 + joy * 5 - hurt * 26
  const open = joy * (24 + strength * 8)
  const mouth = `M${-half} ${top} Q0 ${top + curve} ${half} ${top}`
  if (open > 1) {
    c.save()
    const path = new Path2D(`${mouth}C${half} ${top + open * 1.5} ${-half} ${top + open * 1.5} ${-half} ${top}Z`)
    c.fillStyle = cocoa
    c.fill(path)
    c.clip(path)
    oval(c, 2, top + open * 1.2, half * 0.95, open * 0.56, "#ff8582")
    c.restore()
  }
  stroke(c, mouth, cocoa, 5.7)
}

function fruit(c: Brush, skin: HTMLCanvasElement, emotion: number, strength: number, lookX = 0, lookY = 0, bend = 0) {
  for (const side of [-1, 1]) {
    const y = 83 + side * bend * 11 - strength * 5
    oval(c, 36 * side, y, 20, 13, shade(c, 35 * side - 5, y - 9, 25, ["#ffbc42", "#e86b1b", "#b63914"]), side * 0.36)
  }
  c.drawImage(skin, -120, -120, 240, 240)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(93 * side, 15 - Math.max(0, emotion) * 47)
    c.rotate(side * (0.62 - Math.max(0, emotion) * 1.42) - bend * 0.6)
    oval(c, 0, 4, 17, 25, "#d65b133e")
    oval(c, 0, 0, 16, 23, shade(c, -4, -12, 35, ["#ffde68", "#ffae25", "#f57311", "#d95315"]))
    c.restore()
  }
  sprout(c, bend, strength)
  c.save()
  c.translate(lookX * 8, 2 + lookY * 5)
  expression(c, emotion, strength, lookX, lookY)
  c.restore()
}

type Spring = { x: number; velocity: number; target: number }
const spring = (): Spring => ({ x: 0, velocity: 0, target: 0 })
const snap = (s: Spring, x: number) => { s.x = s.target = x; s.velocity = 0 }

function puppet(canvas: HTMLCanvasElement, skin: HTMLCanvasElement, initial: Reaction, size: number) {
  const c = canvas.getContext("2d")!
  const board = canvas.parentElement!
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  const x = spring(), y = spring(), lookX = spring(), lookY = spring(), flex = spring(), emotion = spring()
  const axes = [x, y, lookX, lookY, flex, emotion]
  let strength = (initial.importance - 1) / 2
  snap(emotion, (initial.rating - 3) / 2)
  snap(x, emotion.x * .94)
  snap(y, strength * .9)
  let width = 1
  let height = 1
  let r = 1
  let lift = 1
  let reach = 1
  let drop = 1
  let next = 0
  let last = 0
  let speed = 1
  let flourish = 0
  let inFlight = false
  let stopTravel: (() => void) | undefined
  const interrupt = () => {
    stopTravel?.()
    inFlight = false
    stopTravel = undefined
  }

  function draw() {
    c.clearRect(0, 0, width, height)
    const cx = width / 2 + x.x * reach
    const cy = lift + y.x * drop
    board.style.setProperty("--ef-x", `${cx}px`)
    board.style.setProperty("--ef-y", `${cy}px`)
    const strain = limit(Math.hypot(x.x * 0.8, y.x), 0, 1)
    const tilt = x.x * -0.18 + flex.x * 0.23
    // Airborne fruit casts a wider, softer shadow. No box shadow around the sprite.
    c.save()
    c.translate(cx, height - 14)
    c.scale(1, 0.145)
    const shadeRadius = r * (1.24 - y.x * 0.32)
    c.globalAlpha = 0.52 + 0.24 * y.x
    oval(c, 0, 0, shadeRadius, shadeRadius, shade(c, 0, 0, shadeRadius, ["#6f3a1959", "#89460d19", "#914a0c00"]))
    c.restore()

    // A living stalk whose cross-section narrows as it stretches.
    const ax = width / 2
    const bx = cx + Math.sin(tilt) * r * 0.73
    const by = cy - r * 0.52
    const spoke = (i: number) => `M${ax + i} 13 C${ax + i} ${42 + 28 * strain} ${bx + 9 + i} ${by - 78} ${bx + i} ${by}`
    const stem = c.createLinearGradient(ax, 9, bx, by)
    stem.addColorStop(0, "#39843b")
    stem.addColorStop(0.56, "#7cb93b")
    stem.addColorStop(1, "#35792f")
    stroke(c, spoke(0), stem, 7 - 3.8 * strain)
    stroke(c, spoke(-1), "#e4ff8773", 1.5 - 0.7 * strain)
    oval(c, ax, 12, 7.2, 7.2, shade(c, ax - 2, 8, 11, ["#b3dd63", "#609b34", "#235527"]))

    // Higher importance opens one, then two new leaves along the actual Bézier.
    for (const t of [0.26, 0.49]) {
      const size = limit((y.x - (t < 0.4 ? 0.16 : 0.64)) * 4, 0, 1)
      if (size === 0) continue
      const u = 1 - t
      const px = ax * u ** 2 * (u + 3 * t) + 3 * (bx + 9) * u * t ** 2 + bx * t ** 3
      const py = 13 * u ** 3 + 3 * (42 + 28 * strain) * u ** 2 * t + 3 * (by - 78) * u * t ** 2 + by * t ** 3
      c.save()
      c.translate(px, py)
      c.rotate(-x.x * 0.69)
      c.scale(t < 0.4 ? -size : size, size)
      c.fillStyle = shade(c, 12, -11, 17, ["#c6ed57", "#6bb23a", "#32792b"])
      c.fill(new Path2D("M0 0Q0 -11 17 -9Q11 3 0 0Z"))
      c.restore()
    }

    c.save()
    c.translate(cx, cy)
    const pull = Math.atan2(y.x * drop + r * 0.55, x.x * reach)
    const stretch = limit(1 + strain * 0.095 + flex.x, 0.79, 1.26)
    c.rotate(pull)
    // The reciprocal axis preserves area through both stretch and compression.
    c.scale(stretch, 1 / stretch)
    c.rotate(tilt - pull)
    c.scale(r / 100, r / 100)
    fruit(c, skin, limit(emotion.x, -1, 1), strength, lookX.x, lookY.x, x.x * -0.24 - flex.x * 1.3)
    c.restore()
  }

  function frame(now: number) {
    next = 0
    const dt = Math.min(0.042, Math.max(0, (now - last) / 1000)) / speed
    last = now
    let moving = false
    for (const axis of axes) {
      const omega = axis === flex ? 25 : axis === emotion ? 34 : 21
      const damping = axis === flex ? 0.39 : axis === x || axis === y ? 0.64 - 0.06 * flourish : 0.95
      for (let t = 0; t < dt; t += 0.005) {
        const step = Math.min(dt - t, 0.005)
        const acceleration = (axis.target - axis.x) * omega ** 2 - 2 * damping * omega * axis.velocity
        axis.velocity += step * acceleration
        axis.x += step * axis.velocity
      }
      if (reduce.matches || (Math.abs(axis.x - axis.target) < 0.0007 && Math.abs(axis.velocity) < 0.015)) snap(axis, axis.target)
      else moving = true
    }
    draw()
    if (moving) next = requestAnimationFrame(frame)
  }
  function resume() {
    if (next || inFlight) return
    const style = getComputedStyle(canvas)
    speed = Math.max(0.6, parseFloat(style.getPropertyValue("--kf-speed")) || 1)
    flourish = parseFloat(style.getPropertyValue("--kf-flourish")) || 0
    last = performance.now()
    frame(last)
  }
  const resize = () => {
    width = Math.min(900, canvas.clientWidth)
    height = Math.min(500, canvas.clientHeight)
    if (!width || !height) return
    canvas.width = width * 2
    canvas.height = height * 2
    c.setTransform(2, 0, 0, 2, 0, 0)
    r = Math.min(width * 0.168, height * 0.227, 74) * size
    lift = r * 1.48 + 34
    reach = Math.max(1, width / 2 - 1.25 * r - 5)
    drop = Math.max(1, height - lift - r * 1.24 - 17)
    board.style.setProperty("--ef-radius", `${r}px`)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    look(event?: PointerEvent) {
      if (reduce.matches) return
      const rect = canvas.getBoundingClientRect()
      lookX.target = event ? limit((event.clientX - rect.left - width / 2 - x.x * reach) / r, -1, 1) : 0
      lookY.target = event ? limit((event.clientY - rect.top - lift - y.x * drop) / r, -1, 1) : 0
      resume()
    },
    grab() {
      interrupt()
      const start = { x: x.x, y: y.x }
      snap(x, x.x)
      snap(y, y.x)
      flex.velocity = -3
      resume()
      return (dx: number, dy: number): Reaction => {
        const horizontal = limit(start.x + dx / reach, -1, 1)
        const vertical = limit(start.y + dy / drop, -0.1, 1)
        snap(x, horizontal)
        snap(y, vertical)
        emotion.target = Math.round(horizontal * 2) / 2
        strength = limit(vertical, 0, 1)
        flex.target = strength * 0.075
        lookX.target = horizontal * 0.75
        lookY.target = vertical * 0.9
        // Do not put a spring between the pointer and the grabbed point.
        draw()
        resume()
        return { rating: emotion.target * 2 + 3, importance: Math.round(strength * 2) + 1 }
      }
    },
    settle(result: Reaction, sent: boolean) {
      emotion.target = (result.rating - 3) / 2
      strength = (result.importance - 1) / 2
      x.target = sent ? 0 : emotion.target * 0.94
      y.target = sent ? 0 : strength * 0.9
      lookX.target = 0
      lookY.target = 0
      flex.target = 0
      if (motion) {
        // Re-grabbing uses these live coordinates, even halfway through a rebound.
        interrupt()
        cancelAnimationFrame(next)
        next = 0
        const origin = axes.map((axis) => axis.x)
        inFlight = true
        stopTravel = motion(canvas, sent ? 580 : 420, (p) => {
          for (const [i, axis] of axes.entries()) {
            axis.x = origin[i] + (axis.target - origin[i]) * p
            axis.velocity = 0
          }
          const phase = limit(p, 0, 1)
          flex.x += Math.sin(phase * 2 * Math.PI) * (1 - phase) * (sent ? -0.23 - strength * 0.045 : 0.115)
          x.x = limit(x.x, -1, 1)
          y.x = limit(y.x, -0.1, 1)
          draw()
        }, { ease: "spring", complete: () => { inFlight = false } })
        return
      }
      flex.velocity = sent ? -8.5 - 2 * strength : 3.8
      resume()
    },
    destroy() {
      interrupt()
      observer.disconnect()
      cancelAnimationFrame(next)
    },
  }
}

function readout(s: Feedback) {
  return {
    level: priorities[s.importance - 1],
    label: sentiments[s.rating - 1],
    saved: received(s),
  }
}

export const elasticFeedback = definePrimitive({
  name: "elastic-feedback",
  state: (): Feedback => ({ ...defaults, dragging: false, saved: null, prior: null, editing: false, pointer: false, sendOnRelease: true }),
  controlled: ["rating", "importance", "saved"],
  api: (context) => {
    const { store } = context
    let initial = defaults
    let unbind: (() => void) | undefined
    let skin: HTMLCanvasElement | undefined
    let actor: ReturnType<typeof puppet> | undefined
    const atRest = (saved: Reaction | null) => !!saved || (initial.rating === defaults.rating && initial.importance === defaults.importance)
    const getSkin = (el: HTMLElement) => skin ??= peel(el.ownerDocument)
    let stopStamp: (() => void) | undefined
    function clearStamp() {
      stopStamp?.()
      stopStamp = undefined
    }
    context.onDestroy(() => { unbind?.(); clearStamp() })
    const notify = (detail: FeedbackChange) => {
      context.element("root")?.dispatchEvent(new CustomEvent<FeedbackChange>("keyframery:feedback", { detail, bubbles: true, composed: true }))
    }
    function edit(rating: number, importance: number) {
      if (!Number.isFinite(rating) || !Number.isFinite(importance)) return
      unbind?.()
      unbind = undefined
      clearStamp()
      const reaction = { rating: limit(Math.round(rating), 1, 5), importance: limit(Math.round(importance), 1, 3) }
      store.set({ ...reaction, editing: true, dragging: false })
      actor?.settle(reaction, false)
    }
    function save() {
      unbind?.()
      unbind = undefined
      const { rating, importance, saved } = store.get()
      const value = { rating, importance }
      if (saved?.rating === rating && saved.importance === importance) {
        store.set({ editing: false, dragging: false })
        actor?.settle(value, true)
        return
      }
      clearStamp()
      const face = context.element("handle")?.getBoundingClientRect()
      const stamp = context.element("stamp")
      if (face && stamp) {
        const dock = stamp.getBoundingClientRect()
        const zoom = face.width / dock.width
        const dx = face.left + face.width / 2 - dock.left - dock.width / 2
        const dy = face.top + face.height / 2 - dock.top - dock.height / 2
        if (motion) {
          const reset = () => {
            stamp.style.removeProperty("transform")
            stamp.style.removeProperty("opacity")
          }
          stamp.style.opacity = "0"
          const stop = motion(stamp, 570, (p) => {
            const t = limit(p, 0, 1) ** 2
            const size = 1 + (zoom - 1) * (1 - t)
            const contact = 1 + 0.14 * Math.sin(Math.PI * limit((t - 0.8) / 0.2, 0, 1))
            const dyNow = dy * (1 - t) - 28 * Math.sin(Math.PI * t)
            stamp.style.opacity = String(limit(t * 5, 0, 1))
            stamp.style.transform = `translate(${dx * (1 - t)}px, ${dyNow}px) rotate(${-10 * (1 - t)}deg) scale(${size * contact}, ${size / contact})`
          }, { ease: "house", complete: reset })
          stopStamp = () => { stop(); reset() }
        } else {
          stamp.style.setProperty("--ef-scale", String(zoom))
          stamp.style.setProperty("--ef-from-x", `${dx}px`)
          stamp.style.setProperty("--ef-from-y", `${dy}px`)
        }
      }
      store.set({ saved: value, prior: saved, editing: false, dragging: false })
      actor?.settle(value, true)
      notify({ action: "save", value, previous: saved })
    }
    function undo() {
      const s = store.get()
      if (!s.saved) return
      clearStamp()
      unbind?.()
      unbind = undefined
      const value = s.prior ?? initial
      store.set({ ...value, saved: s.prior, prior: null, editing: false, dragging: false })
      actor?.settle(value, atRest(s.prior))
      notify({ action: "undo", value: s.prior, previous: s.saved })
    }
    return {
      mount(el: HTMLElement) {
        const option = (name: string) => el.closest("[" + name + "]")?.getAttribute(name)
        initial = {
          rating: sentiments.indexOf(option("data-kf-feedback-rating") ?? "") + 1 || defaults.rating,
          importance: priorities.indexOf(option("data-kf-feedback-priority") ?? "") + 1 || defaults.importance,
        }
        const sendOnRelease = option("data-kf-feedback-release") !== "false"
        const size = limit(Number(option("data-kf-feedback-size")) || 100, 60, 100) / 100
        store.set({ ...initial, sendOnRelease })
        actor = puppet(el as HTMLCanvasElement, getSkin(el), initial, size)
        return () => { actor?.destroy(); actor = undefined }
      },
      drawStamp(el: HTMLElement, s: Reaction) {
        const canvas = el as HTMLCanvasElement
        canvas.width = canvas.height = 144
        const c = canvas.getContext("2d")!
        c.translate(72, 82)
        c.scale(0.56, 0.56)
        fruit(c, getSkin(el), (s.rating - 3) / 2, (s.importance - 1) / 2)
      },
      look(event?: PointerEvent) {
        if (!store.get().dragging) actor?.look(event)
      },
      setRating: (rating: number) => edit(rating, store.get().importance),
      setImportance: (importance: number) => edit(store.get().rating, importance),
      save,
      undo,
      keydown(event: KeyboardEvent) {
        const { rating, importance } = store.get()
        const point = { ArrowLeft: [rating - 1, importance], ArrowRight: [rating + 1, importance],
          ArrowUp: [rating, importance - 1], ArrowDown: [rating, importance + 1],
          Home: [1, importance], End: [5, importance] }[event.key]
        if (point) {
          event.preventDefault()
          edit(point[0], point[1])
        } else if (event.key === "Escape" && !store.get().dragging && store.get().editing) {
          event.preventDefault()
          const value = store.get().saved ?? initial
          store.set({ ...value, editing: false })
          actor?.settle(value, atRest(store.get().saved))
        } else if (event.key === " " || event.key === "Enter") {
          event.preventDefault()
          if (!event.repeat) save()
        }
      },
      drag(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0 || !event.isPrimary || !actor) return
        unbind?.()
        clearStamp()
        const old = store.get()
        const move = actor.grab()
        store.set({ dragging: true, pointer: true })
        unbind = bindDrag(el, event, {
          cancelOnEscape: true,
          onMove: ({ x, y }) => store.set(move(x - event.clientX, y - event.clientY)),
          onEnd: (_, canceled) => {
            unbind = undefined
            if (!canceled) {
              if (old.sendOnRelease) return save()
              store.set({ editing: true, dragging: false })
              actor?.settle(store.get(), false)
              return
            }
            store.set({ ...old, dragging: false })
            actor?.settle(old, !old.editing && atRest(old.saved))
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof readout>>({
      state: readout,
      bind: (el, { api }) => api.mount(el.querySelector<HTMLCanvasElement>(".ef-fruit")!),
      attrs: (s) => ({
        "data-kf-engine": motion ? "motion" : undefined,
        "data-saved": received(s) ? "" : undefined,
        "data-dragging": s.dragging ? "" : undefined,
        "data-level": String(s.importance),
      }),
      on: {
        pointermove: (event, { api }) => api.look(event as PointerEvent),
        pointerleave: (_, { api }) => api.look(),
      },
    }),
    fruit: slot({
      attrs: () => ({ "aria-hidden": "true" }),
    }),
    handle: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", "Space", "Escape"],
      attrs: (s) => ({
        tabindex: "0",
        "data-pointer": s.pointer ? "" : undefined,
        "aria-label": "Rate this experience",
        "aria-description": (s.sendOnRelease ? "Pull sideways to rate, down for importance, then release. " :
          "Pull sideways to rate, down for importance, then choose Send feedback. ") +
          "Use left and right to rate, down and up for importance, Enter to send.",
        "aria-valuemin": "1",
        "aria-valuemax": "5",
        "aria-valuenow": String(s.rating),
        "aria-valuetext": `${sentiments[s.rating - 1]}, ${priorities[s.importance - 1]} importance`,
      }),
      on: {
        pointerdown: (event, { api, el }) => { if (el) api.drag(event as PointerEvent, el) },
        keydown: (event, { api, store }) => {
          store.set({ pointer: false })
          api.keydown(event as KeyboardEvent)
        },
        blur: (_, { store }) => store.set({ pointer: false }),
      },
    }),
    rating: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (s, { key }) => ({
        type: "button",
        "aria-pressed": String(sentiments[s.rating - 1] === key),
      }),
      press: ({ api, key }) => api.setRating(sentiments.indexOf(key) + 1),
    }),
    priority: slot({
      attrs: () => ({ "aria-label": "Feedback importance" }),
      bind: (el, { store }) => {
        const field = el as HTMLSelectElement
        const sync = () => {
          const value = priorities[store.get().importance - 1]
          if (field.value !== value) field.value = value
        }
        queueMicrotask(sync)
        return store.subscribe(sync)
      },
      on: { change: (event, { api }) => api.setImportance(priorities.indexOf((event.target as HTMLSelectElement).value) + 1) },
    }),
    action: slot({
      attrs: (s) => ({
        type: "button",
        "aria-label": received(s) ? `Undo ${sentiments[s.rating - 1]} feedback, ${priorities[s.importance - 1]} importance` : "Send feedback",
      }),
      press: ({ store, api }) => received(store.get()) ? api.undo() : api.save(),
    }),
    stamp: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      bind: (el, { api, store }) => {
        let prior: Reaction | null = null
        const update = () => {
          const { saved } = store.get()
          if (saved && saved !== prior) api.drawStamp(el, saved)
          prior = saved
        }
        update()
        return store.subscribe(update)
      },
    }),
  }),
  agent: { actions: ["setRating", "setImportance", "save", "undo"] },
})
