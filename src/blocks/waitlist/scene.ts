/* Moves the ticket: tilt, light, the pull on the stub, the tear, the seal and what is left afterwards.
   At rest the text and the form are the real page, laid over the drawn card. While the paper bends they
   are printed on it instead, so they bend too, and the real ones wait underneath. */
import { paper } from "./paper"
import { copyOnto } from "./print"
import { bend, createTicket, type Layout, type Look, type Pose, type Ticket } from "./ticket"

type Drive = (el: Element, ms: number, update: (p: number) => void, options?: { ease?: "linear"; complete?: () => void }) => () => void
type Options = {
  drive?: Drive
  joined: boolean
  /** The email is complete, so the stub may come off. */
  ready(): boolean
  /** Joining or joined: the stub is out of the visitor's hands. */
  locked(): boolean
  /** The visitor pulled the stub: off if the email is there, or as far as it goes without one. */
  pulled(): void
}
type Pair = readonly [number, number]

const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
const smooth = (n: number) => { const c = clamp(n); return c * c * (3 - 2 * c) }
const out = (n: number) => 1 - (1 - n) ** 4

/* How a hand tears a stub, timed from a 30 fps recording: 20 frames from closed to free. It opens fast,
   catches for about four frames while the paper takes the strain, then runs to the end. */
const tearAt = (p: number) => p < 0.22 ? 0.42 * smooth(p / 0.22) : p < 0.42 ? 0.42 + 0.05 * ((p - 0.22) / 0.2) : 0.47 + 0.53 * ((p - 0.42) / 0.58) ** 1.6
const STRAIN = 0.1
/** How far the stub tears without an email before it seals again, and how far it must go to come off with one. */
const HALF = 0.5
/** Pixels per second squared, at full speed. */
const GRAVITY = 1900

class Spring {
  value = 0
  speed = 0
  target = 0
  constructor(readonly stiffness: number, readonly damping: number) {}
  step(dt: number) {
    this.speed += ((this.target - this.value) * this.stiffness - this.speed * this.damping) * dt
    this.value += this.speed * dt
    if (Math.abs(this.target - this.value) < 1e-4 && Math.abs(this.speed) < 1e-3) { this.value = this.target; this.speed = 0; return false }
    return true
  }
  jump(value: number) { this.value = this.target = value; this.speed = 0 }
}

export function createScene(root: HTMLElement, { drive, joined, ready, locked, pulled }: Options) {
  const find = <T extends Element = HTMLElement>(name: string) => root.querySelector<T & HTMLElement>(".wl-" + name)!
  const stage = find("stage"), ticket = find("ticket"), canvas = find<HTMLCanvasElement>("canvas")
  const pass = find("pass"), stub = find("stub"), number = find("number"), done = find("done")
  const calm = matchMedia("(prefers-reduced-motion: reduce)")

  const tiltX = new Spring(130, 17), tiltY = new Spring(130, 17), give = new Spring(210, 11), shift = new Spring(90, 17), swing = new Spring(120, 9)
  const springs = [tiltX, tiltY, give, shift, swing]
  const pose = { torn: 0, angle: 0, give: 0, lift: 0, stub: [0, 0, 0, 0, 1], tilt: [0, 0], sweep: 0, light: [0, 0, 0], shift: 0 } as { -readonly [K in keyof Pose]: Pose[K] extends number ? number : number[] }
  let layout: Layout, look: Look, old: Look | undefined, rolled = 1, card: Ticket | null = null
  /** `loose`: the stub is off, in the hand or falling. `free`: the visitor is in and the pass stands alone. */
  let loose = joined, free = joined, wide = false, printed = false, stale = false
  let frame = 0, last = 0, seen = false, visible = false, alive = true
  const stops = new Set<() => void>()
  let stopRoller = () => {}, stopWait = () => {}

  // ---------------------------------------------------------------- time
  function play(ms: number, update: (p: number) => void, complete?: () => void) {
    if (calm.matches) { update(1); complete?.(); wake(); return () => {} }
    let stop = () => {}
    const end = () => { stops.delete(cancel); complete?.() }
    const cancel = () => { stops.delete(cancel); stop() }
    const step = (p: number) => { update(p); wake() }
    stops.add(cancel)
    if (drive) stop = drive(root, ms, step, { ease: "linear", complete: end })
    else {
      const length = ms * (parseFloat(getComputedStyle(root).getPropertyValue("--kf-speed")) || 1), from = performance.now()
      let id = 0
      const tick = (now: number) => {
        const p = clamp((now - from) / length)
        step(p)
        if (p < 1) id = requestAnimationFrame(tick)
        else end()
      }
      id = requestAnimationFrame(tick)
      stop = () => cancelAnimationFrame(id)
    }
    return cancel
  }
  const halt = () => { stopRoller(); rolled = 1; old = undefined; for (const stop of [...stops]) stop() }

  function wake() { if (!frame && alive && visible) { last = 0; frame = requestAnimationFrame(loop) } }
  function loop(now: number) {
    frame = 0
    let time = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, moving = false
    last = now
    if (calm.matches) for (const spring of springs) spring.jump(spring.target)
    else for (; time > 0; time -= 1 / 240) {
      moving = false
      for (const spring of springs) moving = spring.step(Math.min(time, 1 / 240)) || moving
    }
    render()
    if ((moving || grip?.loose) && visible && !frame) frame = requestAnimationFrame(loop)
  }

  // ---------------------------------------------------------------- draw
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  function linear(colour: string) {
    probe.clearRect(0, 0, 1, 1)
    probe.fillStyle = colour
    probe.fillRect(0, 0, 1, 1)
    return Array.from(probe.getImageData(0, 0, 1, 1).data.slice(0, 3), c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) as unknown as Look["paper"]
  }

  function render() {
    pose.give = give.value
    pose.tilt = [tiltX.value, tiltY.value]
    pose.shift = shift.value
    if (grip?.loose) follow(grip)
    const bent = !!card && ((pose.torn > 0 && pose.stub[4] > 0) || Math.abs(give.value) > 1e-3)
    if (bent !== printed || (bent && stale)) {
      printed = bent
      if (bent) {
        pass.style.transform = stub.style.transform = "none"
        card!.ink((pen) => { copyOnto(pen, pass, ticket, number); copyOnto(pen, stub, ticket) })
      }
      root.toggleAttribute("data-printed", bent)
      stale = false
    }
    if (!printed) {
      const turn = `perspective(1500px) rotateX(${tiltX.value}rad) rotateY(${tiltY.value}rad)`
      pass.style.transform = `${turn} translateX(${shift.value}px)`
      const [x, y, spin, , here] = pose.stub, [dx, dy] = layout.upright ? [layout.mirror ? y : -y, x] : [layout.mirror ? -x : x, y]
      // Once it has fallen it goes home, or the hidden form would let the page scroll sideways
      stub.style.transform = here && (x || y) ? `translate(${dx}px, ${dy}px) rotate(${layout.mirror === layout.upright ? spin : -spin}rad)` : turn
    }
    card?.draw(pose as unknown as Pose, look, printed, old, rolled)
  }

  // ---------------------------------------------------------------- the foil number
  let shown = "", rolling = false, stopRoll = () => {}
  function print(from: string, to: string, p: number) {
    const style = getComputedStyle(number), box = { x: pass.offsetLeft + number.offsetLeft, y: pass.offsetTop + number.offsetTop, w: number.offsetWidth, h: number.offsetHeight }
    card?.stamp(parseFloat(style.fontSize), (pen) => {
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      pen.letterSpacing = style.letterSpacing
      pen.textBaseline = "alphabetic"
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(to)
      const base = box.y + (box.h - up - down) / 2 + up
      const start = style.direction === "rtl" ? box.x + box.w - pen.measureText(to).width : box.x
      if (p >= 1 || from.length !== to.length) { pen.fillText(to, start, base); return }
      pen.beginPath()
      pen.rect(0, box.y, layout.width, box.h)
      pen.clip()
      // A numbering wheel: only the digits that change turn, the last one first
      for (let i = 0; i < to.length; i++) {
        const x = start + pen.measureText(to.slice(0, i)).width, turn = out(clamp(p * 1.5 - (to.length - 1 - i) * 0.09))
        if (from[i] === to[i]) pen.fillText(to[i], x, base)
        else { pen.fillText(from[i], x, base - turn * box.h); pen.fillText(to[i], x, base + (1 - turn) * box.h) }
      }
    })
  }
  function stamp() {
    const text = number.textContent ?? ""
    if (!layout || text === shown) return
    const from = shown
    shown = text
    stopRoll()
    rolling = locked() && from.length === text.length
    measure()
    if (rolling) stopRoll = play(900, (p) => print(from, text, p), () => { rolling = false })
  }

  // ---------------------------------------------------------------- size and colour
  /** The canvas keeps close to the card. Before the stub moves it grows to the edges of the screen, so
      the stub leaves the screen and not the canvas. */
  function fit() {
    const style = getComputedStyle(ticket), upright = style.flexDirection.startsWith("column")
    const box = ticket.getBoundingClientRect(), zoom = box.width / (ticket.offsetWidth || 1) || 1
    const reach = wide ? 1e4 : 110
    const room = (edge: number, least = 0) => Math.max(least, Math.min(reach, Math.floor(edge / zoom)))
    const pad = [wide ? room(box.top, 100) : 100, room(document.documentElement.clientWidth - box.right), wide ? room(innerHeight - box.bottom, 140) : 140, room(box.left)] as const
    layout = { width: ticket.offsetWidth, height: ticket.offsetHeight, cut: upright ? pass.offsetHeight : pass.offsetWidth, upright, mirror: style.direction === "rtl", pad }
    Object.assign(canvas.style, { top: -pad[0] + "px", left: -pad[3] + "px", width: layout.width + pad[1] + pad[3] + "px", height: layout.height + pad[0] + pad[2] + "px" })
    card?.layout(layout)
  }
  function measure() {
    fit()
    const { upright } = layout
    for (const el of [pass, stub]) el.style.transformOrigin = `${layout.width / 2 - el.offsetLeft}px ${layout.height / 2 - el.offsetTop}px`
    shift.target = rest()
    if (!free || !seen) shift.jump(rest())
    root.style.setProperty("--wl-stub", (upright ? stub.offsetHeight : 0) + "px")
    // A long number or name shrinks to fit the card
    number.style.fontSize = ""
    const text = number.firstElementChild as HTMLElement, share = Math.min(1, number.clientWidth / (text.offsetWidth || 1))
    if (share < 1) number.style.fontSize = parseFloat(getComputedStyle(number).fontSize) * share + "px"
    if (!rolling) print(shown, shown, 1)
    stale = true
    if (look) render()             // a resized canvas is blank until it is drawn again
  }
  function widen(on: boolean) { if (wide !== on) { wide = on; root.toggleAttribute("data-wide", on); fit(); render() } }
  /** Where the pass comes to rest. On phones it stays put and the buttons take the stub's place. */
  const rest = () => free && !layout.upright ? (layout.width - layout.cut) / 2 * (layout.mirror ? -1 : 1) : 0

  function colours() {
    const style = getComputedStyle(canvas), stock = linear(style.color), number = (name: string, fallback: number) => { const n = parseFloat(style.getPropertyValue(name)); return Number.isNaN(n) ? fallback : n }
    const next: Look = {
      paper: stock, edge: stock.map(c => c * 0.38) as unknown as Look["paper"], foil: linear(style.outlineColor),
      shade: linear(style.getPropertyValue("--wl-backdrop"))[1] < 0.1 ? 1.9 : 1, corner: number("--wl-corners", 16), grain: number("--wl-grain", 1),
    }
    const same = !look || String([look.paper, look.foil]) === String([next.paper, next.foil])
    if (!same && seen) {
      // Print the new colour over the old one, with the light following the roller
      stopRoller()
      old = look
      stopRoller = play(900, (p) => { rolled = p < 1 ? smooth(p) : 1; pose.sweep = 0.3 * Math.sin(Math.PI * p) }, () => { old = undefined; stale = true })
    }
    look = next
  }
  function refresh() {
    if (!alive) return
    colours()
    measure()
  }

  // ---------------------------------------------------------------- the tear
  /** Set how far the perforation has gone. The halves open wider the further it runs. */
  function open(torn: number, angle = (layout.upright ? 0.3 : 0.45) * torn ** 1.35) {
    pose.torn = torn
    pose.angle = angle
    pose.lift = 90 * torn
    give.target = 0.035 * torn
  }
  /** Joining. Take up the strain, or let the stub fall if the visitor already pulled it off. */
  function strain() {
    halt()
    widen(true)
    if (loose || pose.torn >= HALF) return run(pose.torn)
    const from = pose.torn
    if (from < STRAIN) play(260, (p) => open(from + (STRAIN - from) * out(p)))
    // The light keeps crossing the foil until the server answers
    const wait = () => { stopWait = play(1500, (p) => { pose.sweep = -0.62 * Math.sin(Math.PI * smooth(p)) }, () => { if (!calm.matches && locked() && !free) wait() }) }
    wait()
  }
  /** Tear on from here to the end, then let go. */
  function run(from: number) {
    if (loose) return fall()
    const angle = pose.angle
    let skip = 0
    while (skip < 1 && tearAt(skip) < from) skip += 0.01
    // 960 ms at full speed is 670 ms in the default Subtle style, as recorded
    play(960 * (1 - skip), (p) => {
      const torn = Math.max(from, tearAt(skip + (1 - skip) * p)), own = (layout.upright ? 0.3 : 0.45) * torn ** 1.35
      open(torn, Math.max(own, angle))
    }, fall)
  }
  /** The server said yes. */
  function tear() {
    if (loose || pose.torn >= HALF) { if (loose) welcome(380); else after = true; return }
    halt()
    after = true
    run(pose.torn)
  }
  let after = false, tossed: Pair = [150, -70]
  const down = (): Pair => layout.upright ? [1, 0] : [0, 1]

  /** Off the pass. It keeps what speed it had, and gravity does the rest until it is off the screen. */
  function fall() {
    loose = true
    stub.inert = true
    give.target = 0
    give.speed = -1.1
    const [x, y, spin] = pose.stub, torn = pose.torn, lift = pose.lift, [gx, gy] = down(), [vx, vy] = tossed
    const box = ticket.getBoundingClientRect(), zoom = box.width / layout.width || 1
    const drop = Math.max(260, (innerHeight - box.top) / zoom - (layout.upright ? layout.cut + x : y) + 150), v = vx * gx + vy * gy
    const time = (Math.sqrt(Math.max(0, v * v + 2 * GRAVITY * drop)) - v) / GRAVITY
    const turn = clamp((layout.upright ? 0.35 : 0.5) + vx * 0.0006, -1.4, 1.4)
    if (after) welcome(380)
    play(time * 1000, (p) => {
      const s = p * time, pull = GRAVITY / 2 * s * s
      pose.torn = torn + (1.4 - torn) * out(clamp(p * 2.5))
      pose.lift = lift * (1 - smooth(p * 2))
      pose.stub = [x + vx * s + gx * pull, y + vy * s + gy * pull, spin + turn * s, -0.55 * smooth(s / 0.8), p < 1 ? 1 : 0]
    }, () => { stub.style.visibility = "hidden"; tossed = [150, -70]; if (free) arrive() })
  }
  /** Both have come to rest. If the result is below the screen, bring it up, but never for a scripted demo. */
  let byHand = false
  function arrive() {
    widen(false)
    const under = done.getBoundingClientRect().bottom + 24 - innerHeight, spare = ticket.getBoundingClientRect().top - 24
    if (byHand && Math.min(under, spare) > 0) scrollBy({ top: Math.min(under, spare), behavior: "smooth" })
  }
  /** The pass waits for the stub to clear, slides to the middle, and the result takes the keyboard. */
  function welcome(wait: number) {
    after = false
    free = true
    stopWait()
    root.dataset.free = ""
    let moved = false
    play(1500, (p) => {
      pose.sweep = -0.62 * Math.sin(Math.PI * smooth(p))
      if (!moved && p * 1500 >= wait) { moved = true; shift.target = rest() }
    }, () => { if (pose.stub[4] === 0) arrive() })
    // The framework shows it a frame or two after the answer
    const show = (tries: number) => { if (done.hidden && tries) requestAnimationFrame(() => show(tries - 1)); else done.focus({ preventScroll: true }) }
    show(20)
  }

  /** Close the perforation again, from the tip back to the start, like a zip. */
  function seal(ms: number, pause = 0) {
    const from = pose.torn, angle = pose.angle
    play(ms + pause, (p) => {
      const left = 1 - smooth((p * (ms + pause) - pause) / ms)
      open(from * left, angle * left)
    }, () => { give.speed = -0.5; widen(false) })
  }
  function mend() {
    halt()
    after = false
    if (!loose) return seal(420)
    // The stub was already off: bring it back up, then seal it on
    const [x, y, spin, tumble] = pose.stub, torn = pose.torn, angle = pose.angle, lift = pose.lift
    stub.style.visibility = ""
    play(560, (p) => {
      const left = 1 - out(p)
      pose.stub = [x * left, y * left, spin * left, tumble * left, 1]
      pose.torn = 1 + (torn - 1) * left
      pose.angle = 0.12 + (angle - 0.12) * left
      pose.lift = lift * left
    }, () => { loose = false; stub.inert = false; seal(420) })
  }
  /** No email yet: it goes as far as it will, holds for a moment, and seals itself. */
  function refuse() {
    halt()
    if (pose.torn > 0.12) return seal(620, 110)
    const from = pose.torn
    play(520, (p) => open(p < 0.35 ? from + (0.085 - from) * out(p / 0.35) : 0.085 * (1 - smooth((p - 0.35) / 0.65))))
  }

  function settle() {
    pose.torn = 1.4
    pose.stub = [0, 0, 0, 0, 0]
    stub.inert = true
    stub.style.visibility = "hidden"
    root.dataset.free = ""
  }
  function renew() {
    halt()
    loose = free = after = false
    stub.inert = false
    stub.style.visibility = ""
    delete root.dataset.free
    pose.stub = [0, 0, 0, 0, 1]
    open(0, 0)
    give.jump(0)
    shift.jump(0)
    widen(false)
    tiltX.value = 0.5              // a fresh ticket is dealt onto the page
    play(420, (p) => { ticket.style.opacity = String(p) })
    play(1300, (p) => { pose.sweep = 0.6 * (1 - out(p)) })
  }

  /** The first time it is seen, the card rocks once and the light crosses the number. */
  function enter() {
    let rocked = false
    play(2000, (p) => {
      const now = clamp((p - 0.25) / 0.75)
      if (now && !rocked) { rocked = true; tiltX.speed = 4.6 }
      pose.sweep = -0.62 * Math.sin(Math.PI * smooth(now))
    })
  }

  // ---------------------------------------------------------------- pointer
  type Grip = { id: number; from: Pair; at: Pair; now: Pair; when: number; speed: Pair; loose: boolean; caught: number; room: number }
  let grip: Grip | undefined
  /** A pointer in ticket space: along the ticket from the pass to the stub, and down the perforation. */
  function locate(event: { clientX: number; clientY: number }): Pair {
    const box = ticket.getBoundingClientRect(), zoom = box.width / layout.width || 1
    const x = (event.clientX - box.left) / zoom, y = (event.clientY - box.top) / zoom, { width, upright, mirror } = layout
    return upright ? [y, mirror ? x : width - x] : [mirror ? width - x : x, y]
  }
  function aim(event: PointerEvent) {
    if (grip && event.pointerId === grip.id) drag(event)
    if (event.pointerType === "touch") return
    const box = stage.getBoundingClientRect(), own = ticket.getBoundingClientRect(), zoom = own.width / layout.width || 1
    const x = (event.clientX - box.left) / box.width - 0.5, y = (event.clientY - box.top) / box.height - 0.5
    const hold = grip || stub.contains(document.activeElement) ? 0.35 : 1       // keep the form steady while someone types
    tiltY.target = clamp(x * 2, -1, 1) * 0.13 * hold
    tiltX.target = clamp(y * 2, -1, 1) * -0.11 * hold
    pose.light = [(event.clientX - own.left) / zoom, (event.clientY - own.top) / zoom, 1]
    wake()
  }
  function leave() {
    if (grip) return
    tiltX.target = tiltY.target = 0
    pose.light[2] = 0
    wake()
  }
  function press(event: PointerEvent) {
    const target = event.target as Element, touch = event.pointerType === "touch"
    if (event.button || grip || calm.matches || locked() || target.closest("input, button, label")) return
    // A finger on the stub is usually scrolling the page, so it can only pull by the grip
    if (touch && !target.closest(".wl-hint")) return
    const at = locate(event), { upright, mirror } = layout
    const edge = upright ? innerHeight - event.clientY : mirror ? event.clientX : innerWidth - event.clientX
    grip = { id: event.pointerId, from: at, at, now: at, when: event.timeStamp, speed: [0, 0], loose: false, caught: 0, room: touch ? clamp(edge - 24, 40, 130) : Infinity }
    if (event.isTrusted) stub.setPointerCapture(event.pointerId)       // a scripted demo has no pointer to hold
    halt()
    widen(true)
  }
  function drag(event: PointerEvent) {
    const held = grip!, at = locate(event), ms = Math.max(1, event.timeStamp - held.when)
    held.speed = [0, 1].map(i => held.speed[i] * 0.5 + (at[i] - held.now[i]) / ms * 500) as unknown as Pair
    held.now = at
    held.when = event.timeStamp
    if (held.loose) { swing.target = clamp(held.speed[0] * 0.0004, -0.5, 0.5); wake(); return }
    // Find the tear that puts the paper under the pointer. The top of the stub moves the most, so a hand
    // lower down pulls as if it held it there.
    const cross = layout.upright ? layout.width : layout.height, hold: Pair = [held.from[0], Math.min(held.from[1], cross * 0.12)]
    const along = at[0] - held.from[0], across = Math.abs(at[1] - held.from[1]), angle = (torn: number) => 0.62 * torn ** 0.9
    const moved = (torn: number) => bend(layout, torn, angle(torn), hold)[0] - hold[0]
    // A finger may pull any way it likes, and gets the stub off before it runs out of screen
    const pull = held.room < Infinity ? Math.max(along + across * 0.35, across) * Math.max(1, moved(1) / held.room) : along + across * 0.35
    const most = ready() ? 1 : HALF
    let low = 0, high = most
    if (pull >= moved(most)) low = most
    else for (let i = 0; i < 14 && pull > 0; i++) { const middle = (low + high) / 2; if (moved(middle) < pull) low = middle; else high = middle }
    halt()
    open(low, angle(low))
    if (low === 1) {
      // It is off, and in the visitor's hand
      held.loose = loose = true
      swing.jump(0)
      give.target = 0
      give.speed = -1.1
      const torn = pose.torn, lift = pose.lift, wide = pose.angle
      play(320, (p) => { held.caught = smooth(p * 1.8); pose.torn = torn + 0.4 * out(p); pose.lift = lift * (1 - 0.7 * smooth(p)); pose.angle = wide * (1 - 0.6 * smooth(p)) })
    } else if (low === HALF && !ready()) { grip = undefined; pulled() }
    wake()
  }
  /** Keep the spot the visitor is holding under the pointer. */
  function follow(held: Grip) {
    const at = bend(layout, pose.torn, pose.angle, held.from), cross = layout.upright ? layout.width : layout.height, length = layout.upright ? layout.height : layout.width
    const middle = [(layout.cut + length) / 2, cross / 2], x = at[0] - middle[0], y = at[1] - middle[1], spin = swing.value, c = Math.cos(spin), s = Math.sin(spin)
    pose.stub = [(held.now[0] - middle[0] - x * c + y * s) * held.caught, (held.now[1] - middle[1] - x * s - y * c) * held.caught, spin, 0, 1]
    swing.target *= 0.9
  }
  function drop(event: PointerEvent) {
    const held = grip
    if (!held || event.pointerId !== held.id) return
    grip = undefined
    const cancelled = event.type === "pointercancel", away = Math.hypot(held.now[0] - held.from[0], held.now[1] - held.from[1])
    if (held.loose) {
      // Let go near the pass and it goes back on. Anywhere else, it is theirs.
      if (cancelled || away < Math.min(60, held.room / 2)) return mend()
      const fresh = event.timeStamp - held.when < 90 ? 1 : 0
      tossed = [clamp(held.speed[0] * fresh, -900, 900), clamp(held.speed[1] * fresh, -900, 900)]
      pulled()
    } else if (!cancelled && !ready() && pose.torn > 0.05) pulled()      // this only asks for the email
    else mend()             // still joined, so nothing is sent and it seals
  }

  // ---------------------------------------------------------------- start
  card = createTicket(canvas, paper, wake)
  if (card) root.dataset.foil = ""
  if (joined) settle()
  shown = number.textContent ?? ""
  refresh()
  void document.fonts.ready.then(refresh)
  const sizes = new ResizeObserver(refresh)
  sizes.observe(root)
  sizes.observe(ticket)
  sizes.observe(pass)
  const words = new MutationObserver(() => { stamp(); stale = true; wake() })
  words.observe(ticket, { childList: true, characterData: true, subtree: true, attributeFilter: ["hidden"] })
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) return
    if (!seen) { seen = true; if (!joined && !calm.matches) enter() }
    wake()
  }, { threshold: 0.2 })
  sight.observe(stage)
  const lost = (event: Event) => { event.preventDefault(); card = null; delete root.dataset.foil; wake() }
  const found = () => { card = createTicket(canvas, paper, wake); if (card) root.dataset.foil = ""; refresh() }
  const scheme = matchMedia("(prefers-color-scheme: dark)")
  const events = new AbortController(), signal = events.signal
  stage.addEventListener("pointermove", aim, { signal })
  stage.addEventListener("pointerleave", leave, { signal })
  stub.addEventListener("pointerdown", press, { signal })
  stub.addEventListener("pointerup", drop, { signal })
  stub.addEventListener("pointercancel", drop, { signal })
  for (const name of ["pointerdown", "keydown"]) stage.addEventListener(name, (event) => { byHand ||= event.isTrusted }, { signal, capture: true })
  canvas.addEventListener("webglcontextlost", lost, { signal })
  canvas.addEventListener("webglcontextrestored", found, { signal })
  scheme.addEventListener("change", refresh, { signal })

  return {
    strain, tear, mend, refuse, renew, refresh,
    /** The pass on its own as a 1200 by 630 image, the size link previews use. */
    async picture() {
      const sheet = Object.assign(document.createElement("canvas"), { width: 1200, height: 630 }), pen = sheet.getContext("2d")!
      const { width, height, cut, upright, pad } = layout, w = upright ? width : cut, h = upright ? cut : height
      const scale = Math.min(960 / w, 470 / h), left = (1200 - w * scale) / 2, top = (630 - h * scale) / 2 - 8
      pen.fillStyle = getComputedStyle(canvas).getPropertyValue("--wl-backdrop") || "#fff"
      pen.fillRect(0, 0, 1200, 630)
      pen.setTransform(scale, 0, 0, scale, left - (layout.mirror && !upright ? width - cut : 0) * scale, top)
      card?.draw({ torn: 1.4, angle: 0, give: 0, lift: 0, stub: [0, 0, 0, 0, 0], tilt: [0, 0], sweep: 0, light: [0, 0, 0], shift: 0 }, look, false)
      pen.drawImage(canvas, -pad[3], -pad[0], width + pad[1] + pad[3], height + pad[0] + pad[2])
      pass.style.transform = "none"
      pass.dataset.shared = ""       // people post this picture, so their address stays off it
      copyOnto(pen, pass, ticket, card ? number : undefined)
      delete pass.dataset.shared
      wake()
      return new Promise<Blob | null>((resolve) => sheet.toBlob(resolve))
    },
    destroy() {
      alive = false
      halt()
      stopRoll()
      cancelAnimationFrame(frame)
      events.abort()
      sizes.disconnect()
      sight.disconnect()
      words.disconnect()
      card?.destroy()
    },
  }
}

export type Scene = ReturnType<typeof createScene>
