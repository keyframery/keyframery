import { bindDrag, css, definePrimitive, dragThreshold } from "@ui-sdk/core"
import { motion } from "../engine"

export const drinks = [
  { id: "melon", title: "Melon", kana: "メロン", cents: 425, base: "#b5ed86", ink: "#134833" },
  { id: "yuzu", title: "Yuzu", kana: "ゆず", cents: 450, base: "#ffdc46", ink: "#68260f" },
  { id: "berry", title: "Berry", kana: "ベリー", cents: 475, base: "#ff9eb6", ink: "#760d36" },
]
export const seats = ["middle", "left", "right"]
export const bagEvent = "gravity-bag:change"
export type BagChange = {
  action: "add" | "remove"
  id: string
  items: string[]
  totalCents: number
}

const product = (id: string) => drinks.find((drink) => drink.id === id)!
const symbols = { USD: "$", EUR: "€", GBP: "£", INR: "₹" }
type Currency = keyof typeof symbols
export const price = (cents: number, currency: Currency = "USD") => symbols[currency] + (cents / 100).toFixed(2)
type Item = { seat: string; id: string }
type State = { items: Item[]; target: boolean; currency: Currency; capacity: number; repeats: boolean }
const subtotal = (items: Item[]) => items.reduce((sum, item) => sum + product(item.id).cents, 0)
const available = (s: State, id: string) => s.items.length < s.capacity && (s.repeats || !s.items.some((item) => item.id === id))

function summary({ items, capacity, currency }: State) {
  return {
    currency,
    count: items.length + " / " + capacity,
    total: price(subtotal(items), currency),
    label: items.length === capacity ? "Bag full" : "Your bag",
  }
}

// Original packaging, rendered once per material. The lining, handles and face are
// independent layers so a can can travel through the opening and sit behind the cloth.
function draw(canvas: HTMLCanvasElement, key: string) {
  const drink = drinks.find((row) => row.id === key)
  const factor = drink ? 2 : 3
  canvas.width = factor * (drink ? 160 : 320)
  canvas.height = factor * (drink ? 368 : 320)
  const c = canvas.getContext("2d")!
  c.scale(factor, factor)
  c.lineJoin = "round"
  c.lineCap = "round"
  type Paint = string | CanvasGradient
  function linear(x: number, y: number, u: number, v: number, stops: [number, string][]) {
    const gradient = c.createLinearGradient(x, y, u, v)
    for (const [at, color] of stops) gradient.addColorStop(at, color)
    return gradient
  }
  function shape(d: string | Path2D, fill: Paint, line?: Paint, thickness = 1) {
    const p = typeof d === "string" ? new Path2D(d) : d
    c.fillStyle = fill
    c.fill(p, "evenodd")
    if (line) {
      c.lineWidth = thickness
      c.strokeStyle = line
      c.stroke(p)
    }
  }
  const stroke = (path: string, ink: Paint, width = 1) => shape(path, "transparent", ink, width)
  function oval(x: number, y: number, w: number, h: number, fill: Paint, edge?: Paint, thickness = 1) {
    const p = new Path2D()
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    shape(p, fill, edge, thickness)
  }
  function text(value: string, x: number, y: number, size: number, color: string) {
    c.fillStyle = color
    c.textAlign = "center"
    c.font = "bold " + size + "px Arial, sans-serif"
    c.fillText(value, x, y)
  }
  function wordmark(x: number, y: number, scale: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.transform(1, 0, -.12, 1, 0, 0)
    shape("M45 14H30C29 9 17 9 17 13C17 18 45 14 45 31C45 52 0 52 0 32H15C16 38 29 38 29 33C29 28 2 32 2 15C2-4 44-6 45 14Z", color)
    shape("M70 0A23 23 0 1 1 70 46A23 23 0 1 1 70 0M70 13A8 10 0 1 1 70 33A8 10 0 1 1 70 13", color)
    shape("M96 1H111V9Q116-1 128 0V16Q112 13 112 28V45H96Z", color)
    shape("M157 1H173V45H158V40C147 54 127 44 127 23C127 3 146-7 157 6ZM150 13A8 10 0 1 1 150 33A8 10 0 1 1 150 13", color)
    c.restore()
  }

  if (drink) {
    const metal = linear(7, 0, 154, 0, [[0,"#666960"],[.06,"#e6e6dd"],[.14,"#818789"],[.24,"#fff"],[.39,"#c4caca"],[.65,"#8b9094"],[.77,"#eff0ec"],[.93,"#858581"],[1,"#e8edf1"]])
    shape("M16 335Q23 345 22 358Q26 366 79 366Q134 366 138 358L144 335Z", metal)
    const body = "M19 9C19 24 5 27 5 47V327Q5 347 21 356Q80 366 139 356Q155 347 155 327V47C155 27 141 24 141 9Z"
    shape(body, drink.base)
    c.save()
    c.clip(new Path2D(body))
    const ink = drink.ink
    wordmark(17, 77, .755, ink)
    text("I C E D   T E A", 80, 61, 10, ink)
    text(drink.kana, 80, 140, 17, ink)
    if (drink.id === "melon") {
      oval(87, 239, 69, 68, "#219061")
      c.save()
      c.clip(new Path2D("M87 171A69 68 0 1 1 87 307A69 68 0 1 1 87 171"))
      for (let i = -6; i <= 6; i++) {
        const y = 239 + i * 23
        stroke("M0 "+(y-85)+"Q66 "+y+" 179 "+(y+43), "#d4f59c", 3)
        stroke("M0 "+(y+85)+"Q66 "+y+" 179 "+(y-43), "#d4f59c", 3)
      }
      c.restore()
      shape("M-2 208Q46 250 137 260Q90 347-2 282Z", "#11613a")
      shape("M-4 208Q46 250 137 260Q80 327-4 276Z", "#fff4bc")
      shape("M-4 208Q46 250 137 260Q72 312-4 265Z", "#ff9756")
      stroke("M85 175Q80 156 97 154M78 160Q90 159 104 161", ink, 6)
    } else if (drink.id === "yuzu") {
      shape("M83 184Q40 191 32 150Q77 149 83 184M83 184Q78 148 132 152Q120 192 83 184", "#245e23")
      oval(91, 236, 71, 58, "#f26a05")
      oval(57, 257, 58, 57, "#fff2b7", "#d84b07", 5)
      for (let i = 0; i < 8; i++) {
        c.save()
        c.translate(57, 257)
        c.rotate(i * Math.PI / 4)
        shape("M2 7L3 48Q23 47 33 36L6 5Z", i%2 ? "#ff9801" : "#ffb200")
        c.restore()
      }
      for (let i = 0; i < 8; i++) oval(96 + i * 6, 208 + Math.sin(i * 4) * 12, 2, 2, "#ffaf33")
    } else {
      shape("M72 195Q45 177 66 150Q86 173 87 192Q89 160 127 159Q114 192 90 196", "#22633f")
      shape("M21 187Q74 163 99 192T95 276Q77 301 55 276T4 229Q-5 201 21 187Z", "#b00842")
      shape("M68 165Q35 167 32 149Q64 151 68 165M56 176Q47 146 63 142Q81 149 56 176M55 175L27 187L62 184L81 197L75 179L107 179L82 166Z", "#115637")
      shape("M72 204Q101 178 143 206T125 299Q93 324 73 289Q33 228 72 204Z", "#fa293b")
      shape("M87 200Q81 180 78 177L111 191L121 161L129 187L154 176L137 198L155 217L117 208L95 223L98 206L67 210Z", "#237541")
      for (const [x, y] of [[74,222],[97,231],[119,221],[143,229],[64,241],[84,247],[106,251],[129,242],[146,255],[74,265],[95,270],[119,263],[134,278],[86,285],[111,284],[101,300]]) {
        oval(x, y, 2.3, 3.5, "#ffe7a7")
      }
      for (const [x, y] of [[15,203],[31,196],[51,200],[24,217],[42,212],[14,233],[37,229],[49,245],[32,251]]) {
        oval(x, y, 2, 3.1, "#ffab9f")
      }
    }
    text("250 ml", 80, 337, 11, ink)
    c.fillStyle = linear(4, 0, 157, 0, [[0,"#190e0566"],[.046,"#110c002e"],[.115,"#ffffff22"],[.235,"#ffffff60"],[.33,"#ffffff0d"],[.48,"#ffffff03"],[.78,"#19090022"],[.9,"#130d063b"],[.965,"#ffffff2e"],[1,"#1d120b55"]])
    c.fillRect(0, 0, 160, 368)
    c.fillStyle = linear(0, 10, 0, 361, [[0,"#23180977"],[.032,"#ffffff66"],[.074,"#32220b15"],[.11,"#ffffff00"],[.92,"#130f0400"],[.965,"#ffffff30"],[1,"#1f170a62"]])
    c.fillRect(0, 0, 160, 368)
    stroke("M-2 38Q78 51 162 38", "#ffffff42", 2)
    stroke("M8 345Q74 362 152 345", "#170b072c", 2)
    c.restore()
    shape("M17 7Q16 4 24 4H135Q144 4 143 7L142 15Q80 24 18 15Z", metal, "#77776d", .65)
    oval(80, 7, 63, 5.7, "#d9dcda", "#969a9a", 1.6)
    oval(80, 6, 56, 3.8, "#858b8e", "#f9fafb", 1)
    oval(80, 6.3, 18, 2.6, metal, "#676e72", .8)
    stroke("M20 12Q74 19 140 12", "#fff9", 1.3)
    return
  }

  if (key === "lining") {
    const handle = "M61 187C68 101 87 13 153 14C211 15 244 113 244 190"
    stroke(handle, "#0f1b63", 17)
    stroke(handle, "#1942ba", 14)
    stroke(handle, linear(78,38,226,169,[[0,"#274dc7"],[.45,"#092695"],[1,"#08175c"]]), 11)
    c.setLineDash([1, 1.6])
    stroke(handle, "#a1c1ff35", 13)
    c.setLineDash([])
    shape("M22 174Q33 155 53 152Q164 159 264 152Q287 155 298 176L290 249H28Z",
      linear(159,153,159,196,[[0,"#4564ed"],[.08,"#153eae"],[.58,"#081444"],[1,"#101e69"]]), "#223ea2")
    shape("M22 174L53 152L45 171L80 195Z", "#0e277f")
    shape("M298 176L264 152L272 171L241 195Z", "#0c1d61")
    return
  }

  if (key === "handles") {
    const arch = "M45 186C45 142 61 64 116 46C172 28 217 42 241 83C262 115 268 140 274 192"
    stroke(arch, "#0b2793", 19)
    stroke(arch, linear(51, 43, 258, 84, [[0,"#244bce"],[.2,"#3f69fe"],[.5,"#3055df"],[.73,"#1739ba"],[1,"#153096"]]), 17)
    c.save()
    c.translate(1.5, 3)
    stroke(arch, linear(51, 43, 258, 84, [[0,"#05156922"],[.3,"#4560d866"],[.68,"#03186961"],[1,"#05185c77"]]), 10)
    c.restore()
    c.save()
    c.translate(-3, -2)
    stroke(arch, "#86a6ff80", 4)
    c.restore()
    c.setLineDash([1, 1.5])
    stroke(arch, "#b9ceff29", 15)
    c.setLineDash([])
    return
  }

  const cloth = new Path2D("M22 173Q51 168 91 173Q160 179 218 173Q271 168 298 175L304 266Q306 280 290 286L263 298Q167 310 58 298L25 287Q14 283 16 263Z")
  shape(cloth, linear(12, 198, 306, 234, [[0,"#1c2d89"],[.08,"#1741ce"],[.14,"#365df5"],[.31,"#234ae1"],[.57,"#1947eb"],[.8,"#1640d8"],[.95,"#112faf"],[1,"#0f258b"]]))
  c.save()
  c.clip(cloth)
  shape("M20 167L57 300L0 300Z", linear(14, 195, 41, 277, [[0,"#06186360"],[.81,"#071b6ca3"],[1,"#546ffc66"]]))
  shape("M296 170L253 305L319 288Z", linear(308,189,272,287,[[0,"#142b9900"],[.75,"#051666ce"],[1,"#15329033"]]))
  shape("M26 287Q117 271 174 281T287 286L273 316L54 316Z", linear(164,277,164,303,[[0,"#2e52c900"],[1,"#07195c99"]]))
  const pleat = (d: string, x: number, y: number, u: number, v: number) =>
    shape(d, linear(x,y,u,v,[[0,"#789eff00"],[.27,"#95aeff38"],[.51,"#3347de0a"],[.74,"#000b532e"],[1,"#03084e00"]]))
  pleat("M18 172Q45 211 83 268L55 164Z",33,205,62,196)
  pleat("M82 174L119 235L104 164Z",94,190,113,179)
  pleat("M299 172Q267 211 237 282L262 173Z",288,204,254,194)
  pleat("M310 261Q243 258 180 291L302 285Z",253,254,259,287)
  pleat("M12 278Q37 249 122 281L12 286Z",56,251,53,281)
  stroke("M16 176Q50 170 99 176T219 175Q270 170 299 178", "#91aaff80", 2)
  stroke("M20 182Q75 180 114 184T249 181Q273 178 300 186", "#0a218566", 1.5)
  c.setLineDash([2, 2])
  stroke("M18 183Q97 184 140 186T300 184", "#7896ff92", .8)
  c.setLineDash([])
  wordmark(74, 209, 1.04, "#fff8da")
  // A woven grain is clipped to the cloth, leaving the printed edges sharp.
  for (let i = 174; i <= 304; i += 1.25) stroke("M0 "+i+"H320", "#d1d9ff14", .4)
  for (let i = 0; i <= 320; i += 1.6) stroke("M"+i+" 166l12 152", "#001a650d", .6)
  c.restore()
  for (const x of [45, 274]) {
    c.save()
    c.translate(x, 179)
    c.rotate(x < 100 ? -.08 : .08)
    c.shadowColor = "#05104fa1"
    c.shadowBlur = 4 * factor
    c.shadowOffsetY = 3 * factor
    shape("M-10-7L10-7L10 20Q7 24-9 21Z", linear(-10,1,10,2,[[0,"#152f9e"],[.4,"#456af1"],[1,"#0d288b"]]))
    c.shadowColor = "transparent"
    c.setLineDash([1.4,1])
    stroke("M-8-3V19H8V-3M-8-2L8 19M-8 19L8-2","#9ab1ff80",.9)
    c.restore()
  }
}

type Pose = { x: number; y: number; angle: number; scale: number }
type Can = Item & { el: HTMLElement; pose: Pose; stop?: () => void }
const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const still = (seat: string): Pose => ({ x: 0, y: 0, scale: 1, angle: seat === "left" ? -6 : seat === "right" ? 6 : 0 })

function move(can: Can, pose: Pose, inside: boolean) {
  can.pose = pose
  can.el.style.transform = "translate3d(" + pose.x + "px," + pose.y + "px,0) rotate(" + pose.angle + "deg) scale(" + pose.scale + ")"
  can.el.style.zIndex = inside ? "2" : "5"
}

// A single parametric arc runs in either direction. At the apex the can passes
// behind the rim. Passing from hand to shelf never changes the product identity.
function arc(start: Pose, end: Pose, apex: number, inward: boolean, t: number, flourish: number) {
  const u = inward ? t : 1 - t
  const shelf = inward ? start : end
  const seat = inward ? end : start
  const lift = clamp(u / .6)
  const fall = clamp((u - .6) / .4)
  const swing = 1 - (1 - lift) ** 2
  const tilt = (shelf.x < 0 ? 1 : -1) * (11 + 8 * flourish)
  return {
    x: mix(shelf.x, seat.x, lift * lift * (3 - 2 * lift)),
    y: mix(mix(shelf.y, apex, swing), seat.y, fall * fall),
    angle: mix(shelf.angle, seat.angle, u) + Math.sin(u * Math.PI) * tilt,
    scale: mix(shelf.scale, seat.scale, u) + .045 * Math.sin(u * Math.PI) * flourish,
  }
}

function animateFlight(el: HTMLElement, duration: number, update: (t: number) => void, complete: () => void) {
  if (motion) return motion(el, duration, update, { ease: "linear", complete })
  const speed = parseFloat(getComputedStyle(el).getPropertyValue("--kf-speed")) || 1
  const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration * speed
  const start = performance.now()
  let frame = 0
  function tick() {
    const t = ms ? clamp((performance.now() - start) / ms) : 1
    update(t)
    if (t < 1) frame = requestAnimationFrame(tick)
    else complete()
  }
  tick()
  return () => cancelAnimationFrame(frame)
}

export const gravityBag = definePrimitive({
  name: "gravity-bag",
  state: (): State => ({ items: [], target: false, capacity: seats.length, repeats: true, currency: "USD" }),
  controlled: ["items"],
  api: ({ store, onDestroy }) => {
    let root: HTMLElement
    let base: HTMLElement
    let bag: HTMLElement
    const cans = new Map<string, Can>()
    const shelf = new Map<string, HTMLElement>()
    function free(id: string) {
      const state = store.get()
      if (available(state, id)) return seats.find((seat) => !state.items.some((item) => item.seat === seat))
    }
    let stopDrag: (() => void) | undefined
    let dragging = false
    let geometry = 0
    onDestroy(() => {
      stopDrag?.()
      for (const can of cans.values()) can.stop?.()
    })

    // Measure in the scene's coordinate system, including when embedded in a scaled preview.
    function layout(can: Can) {
      const box = base.getBoundingClientRect()
      const scale = box.width / base.offsetWidth
      const size = can.el.offsetWidth
      const ox = box.left + (can.el.offsetLeft + size / 2) * scale
      const oy = box.top + (can.el.offsetTop + size * 1.15) * scale
      const product = shelf.get(can.id)!.querySelector<HTMLElement>(".gb-product")!.getBoundingClientRect()
      const source: Pose = {
        x: (product.left + product.width / 2 - ox) / scale,
        y: (product.top + product.height / 2 - oy) / scale,
        angle: 0,
        scale: product.width / (scale * size),
      }
      const headroom = (box.top - root.getBoundingClientRect().top) / scale + can.el.offsetTop - 6
      const apex = -Math.min(size * 1.72, headroom)
      return { box, source, apex, scale }
    }

    function take(seat: string, id?: string) {
      const can = cans.get(seat)!
      can.stop?.()
      if (id) {
        can.id = id
        const tin = shelf.get(id)!.querySelector("canvas")!
        const copy = can.el.querySelector("canvas")!
        copy.width = tin.width
        copy.height = tin.height
        copy.getContext("2d")!.drawImage(tin, 0, 0)
        can.pose = layout(can).source
      }
      can.el.setAttribute("data-moving", "")
      return can
    }

    function fly(can: Can, inward: boolean, direct = false) {
      const start = can.pose
      const { source, apex } = layout(can)
      let end = inward ? still(can.seat) : source
      let measured = geometry
      const lifted = can.el.style.zIndex === "5"
      if (!inward && (lifted || Math.hypot(source.x - start.x, source.y - start.y) < base.offsetWidth * .58)) direct = true
      const home = shelf.get(can.id)!
      home.removeAttribute("data-lift")
      const height = Math.min(apex, start.y, end.y)
      const duration = direct && !bag.getAnimations().length ? 320 : 640
      const flourish = parseFloat(getComputedStyle(can.el).getPropertyValue("--kf-flourish")) || 0
      move(can, start, direct ? inward : !inward && !lifted)
      can.stop = animateFlight(can.el, duration, (t) => {
        if (!inward && measured !== geometry) {
          end = layout(can).source
          measured = geometry
        }
        const p = 1 - (1 - t) ** 3
        const pose = direct
          ? { x: mix(start.x,end.x,p), y: mix(start.y,end.y,p), angle: mix(start.angle,end.angle,p), scale: mix(start.scale,end.scale,p) }
          : arc(start, end, height, inward, t, flourish)
        const inside = direct ? inward : inward ? t > .59 : t < .41
        move(can, pose, inside)
      }, () => {
        can.el.removeAttribute("data-moving")
        if (inward) {
          move(can, still(can.seat), true)
          bag.removeAttribute("data-catch")
          void bag.offsetWidth
          bag.setAttribute("data-catch", "")
        }
      })
    }

    function commit(can: Can, inward: boolean) {
      const previous = store.get().items
      const items = inward ? [...previous, { seat: can.seat, id: can.id }] : previous.filter((item) => item.seat !== can.seat)
      store.set({ items, target: false })
      fly(can, inward)
      root.dispatchEvent(new CustomEvent<BagChange>(bagEvent, {
        bubbles: true,
        detail: { action: inward ? "add" : "remove", id: can.id, items: items.map((item) => item.id), totalCents: subtotal(items) },
      }))
    }

    function add(id: string) {
      const seat = free(id)
      if (!dragging && seat && shelf.has(id)) commit(take(seat, id), true)
    }

    function remove(seat: string) {
      if (!dragging && store.get().items.some((item) => item.seat === seat)) commit(take(seat), false)
    }

    function tip() {
      const last = store.get().items.at(-1)
      if (!last || dragging) return
      if (!cans.get(last.seat)!.el.hasAttribute("data-moving")) {
        bag.removeAttribute("data-pour")
        void bag.offsetWidth
        bag.setAttribute("data-pour", "")
      }
      remove(last.seat)
    }

    return {
      add, remove, tip,
      mount(el: HTMLElement) {
        root = el
        const limit = Number(el.closest("[data-kf-bag-capacity]")?.getAttribute("data-kf-bag-capacity"))
        const currency = el.closest("[data-kf-bag-currency]")?.getAttribute("data-kf-bag-currency")
        const repeats = el.closest("[data-kf-bag-repeats]")?.getAttribute("data-kf-bag-repeats")
        store.set({
          capacity: Number.isFinite(limit) && limit > 0 ? clamp(Math.round(limit), 1, seats.length) : seats.length,
          currency: currency === "EUR" || currency === "GBP" || currency === "INR" ? currency : "USD",
          repeats: repeats !== "false",
        })
        base = el.querySelector<HTMLElement>(".gb-base")!
        bag = el.querySelector<HTMLElement>(".gb-bundle")!
        const observer = new ResizeObserver(() => { geometry++ })
        observer.observe(el)
        return () => observer.disconnect()
      },
      stock(el: HTMLElement, id: string) {
        shelf.set(id, el)
        return () => { shelf.delete(id) }
      },
      seat(el: HTMLElement, seat: string) {
        const can: Can = { el, seat, id: "", pose: still(seat) }
        cans.set(seat, can)
        move(can, can.pose, true)
        return () => { can.stop?.(); cans.delete(seat) }
      },
      pick(event: PointerEvent, el: HTMLElement, key: string, inward: boolean) {
        if (!event.isPrimary || event.button !== 0 || dragging) return
        const seat = inward ? free(key) : key
        if (!seat) return
        stopDrag?.()
        let can: Can | undefined
        let start: Pose
        let metrics: ReturnType<typeof layout>
        let accepted = false
        let throwAt = -Infinity
        let sample = { x: event.clientX, y: event.clientY, time: event.timeStamp }
        stopDrag = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            dragging = true
            can = take(seat, inward ? key : undefined)
            start = can.pose
            metrics = layout(can)
            if (inward) el.setAttribute("data-lift", "")
          },
          onMove: ({ x, y, event: pointer }) => {
            if (!can) return
            const dx = (x - event.clientX) / metrics.scale
            const dy = (y - event.clientY) / metrics.scale
            const pose = { x: start.x + dx, y: start.y + dy, angle: clamp(dx / 9,-12,12), scale: start.scale * 1.04 }
            const near = Math.hypot(pose.x, pose.y)
            const width = metrics.box.width / metrics.scale
            accepted = inward
              ? near < width * .54 || near < Math.hypot(start.x, start.y) * .41
              : dy < -width * .14 || Math.hypot(dx,dy) > width * .29
            // A short, deliberate flick toward the opening carries past the fingertip.
            if (inward) {
              const dt = Math.max(12, pointer.timeStamp - sample.time)
              const vx = (x - sample.x) / (dt * metrics.scale)
              const vy = (y - sample.y) / (dt * metrics.scale)
              const speed = Math.hypot(vx, vy)
              const approach = -(pose.x * vx + pose.y * vy)
              throwAt = Math.hypot(dx, dy) > width * .16 && speed > .62 && approach > .87 * near * speed
                ? pointer.timeStamp : -Infinity
              sample = { x, y, time: pointer.timeStamp }
            }
            if (inward && store.get().target !== accepted) store.set({ target: accepted })
            move(can, pose, !inward && pose.y > -width * .3 && Math.abs(pose.x) < width * .32)
          },
          onEnd: (pointer, canceled) => {
            if (!can) return
            dragging = false
            if (!canceled && (accepted || pointer.timeStamp - throwAt < 80)) commit(can, inward)
            else {
              store.set({ target: false })
              fly(can, !inward, true)
            }
          },
        })
      },
      tilt(event: PointerEvent, el: HTMLElement) {
        if (!event.isPrimary || event.button !== 0 || dragging || !store.get().items.length) return
        stopDrag?.()
        let tipped = false
        stopDrag = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            dragging = true
            bag.removeAttribute("data-pour")
            bag.setAttribute("data-tilting", "")
          },
          onMove: ({ x, y }) => {
            const dx = x - event.clientX
            const dy = y - event.clientY
            const travel = base.getBoundingClientRect().width * .34
            const fraction = clamp(Math.max(Math.abs(dx), -dy) / travel)
            const roll = clamp((dx + Math.min(0, dy) * .52) / travel, -1, 1)
            tipped = fraction > .48
            bag.style.transform = "translateY(" + (-fraction * 6) + "%) rotate(" + (roll * 27) + "deg)"
          },
          onEnd: (_event, canceled) => {
            if (!dragging) return
            dragging = false
            bag.removeAttribute("data-tilting")
            bag.style.removeProperty("transform")
            if (!canceled && tipped) remove(store.get().items.at(-1)!.seat)
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof summary>>({
      state: summary,
      attrs: (s) => ({
        "data-count": String(s.items.length),
        "data-target": s.target ? "" : undefined,
        "data-kf-engine": motion ? "motion" : undefined,
        style: css({ "--gb-weight": String(s.items.length / s.capacity) }),
      }),
      bind: (el, { api }) => api.mount(el),
    }),
    offer: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (s, { key }) => ({
        type: "button", "data-flavor": key,
        "aria-label": "Add " + product(key).title + " tea, " + price(product(key).cents, s.currency),
        disabled: available(s, key) ? undefined : "",
      }),
      bind: (el, { key, api }) => api.stock(el, key),
      press: ({ key, api }) => api.add(key),
      on: { pointerdown: (e, { el, api, key }) => el && api.pick(e, el, key, true) },
    }),
    packed: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (s, { key }) => {
        const item = s.items.find((entry) => entry.seat === key)
        return {
          type: "button", "data-seat": key, "data-item": item?.id,
          "aria-label": item ? "Return " + product(item.id).title + " to shelf" : undefined,
          disabled: !item ? "" : undefined,
        }
      },
      bind: (el, { key, api }) => api.seat(el, key),
      press: ({ api, key }) => api.remove(key),
      on: { pointerdown: (e, { el, api, key }) => el && api.pick(e, el, key, false) },
    }),
    bag: slot({
      attrs: (s) => ({
        type: "button", disabled: s.items.length ? undefined : "",
        "aria-label": s.items.length ? "Tip bag to return the last tea" : "Bag is empty",
      }),
      press: ({ api }) => api.tip(),
      on: { pointerdown: (e, { el, api }) => el && api.tilt(e, el) },
    }),
    art: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ "aria-hidden": "true" }),
      bind: (el, { key }) => {
        if (!seats.includes(key)) draw(el as HTMLCanvasElement, key)
      },
    }),
  }),
  agent: { actions: ["add", "remove", "tip"] },
})
