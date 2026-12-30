import { digits, type Digit } from "./digits"

type Drive = (el: Element, ms: number, update: (progress: number) => void,
  options: { ease: "linear"; exact: true; complete: () => void }) => () => void

type Options = {
  drive: Drive | undefined
  /** How many rows there are, without the group names. */
  count: number
  /** One test per line of the list, in order, and which of those lines are group names. */
  lines: ((pick: string) => boolean)[]
  heads: boolean[]
  /** The ids of the columns, in order. */
  columns: string[]
  pick: () => string
  tone: (pick: string) => number
  shared: (pick: string) => number
  /** Every number a press can cut, so they can be prepared before they are needed. */
  numbers: number[]
}

/** One line of the list. `h` is its height now, `h0` and `h1` where the current move started and ends. */
type Line = {
  el: HTMLElement; lead?: HTMLElement; tail?: HTMLElement
  head: boolean; share: number
  y: number; h: number; h0: number; h1: number
  /** How solid the white face is, and how far the gap below has opened for a hint. */
  w: number; gap: number
  on: boolean; was: boolean; last: boolean
  /** How visible the words are, and how visible they were when the move started. */
  a: number; a0: number
  /** How far the words have moved over for the number, from 0 to 1. */
  s: number
  /** Sizes at full scale. The narrow layout also has a one-line form. */
  leadH: number; tailH: number; tailW: number; flatH: number; flatW: number; card?: boolean
  /** The first line of a wrapped title, the height of the whole title, and if it is cut to one line now. */
  firstW: number; firstH: number; fullH: number; short: boolean
}
/** A colour running out from `x`. Past `far` it has covered everything. */
type Sweep = { tone: number; r: number; x: number }
type Band = [from: number, to: number, tone: number]

const far = 1e5
const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const last = <T,>(items: T[], test: (item: T) => boolean) => items.filter(test).pop()
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ramp = (from: number, to: number, n: number) => { const t = clamp((n - from) / (to - from)); return t * t * (3 - 2 * t) }
const inOut = (t: number) => { t = clamp(t); return t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }
/** Leaves gently and lands softly. Whatever closes follows it, and hands its height to whatever opens. */
const close = (t: number) => { t = clamp(t); return t < .4 ? .5 * (t / .4) ** 2.3 : 1 - .5 * ((1 - t) / .6) ** 3.2 }

export function createScene(root: HTMLElement, options: Options) {
  const { drive, count, heads, columns } = options
  const list = root.querySelector<HTMLElement>(".ic-list")!
  const canvas = root.querySelector<HTMLCanvasElement>(".ic-paint")!
  const ink = canvas.getContext("2d")!
  if (!ink) {
    // Without a canvas the plain list from style.css stays, and it only shows the rows that match
    const sync = () => {
      const pick = options.pick(), rows = list.querySelectorAll<HTMLElement>(".ic-row"), tests = options.lines.filter((_, i) => !heads[i])
      list.dataset.plain = pick ? "some" : "all"
      rows.forEach((row, i) => row.toggleAttribute("data-off", !!pick && !tests[i]?.(pick)))
    }
    sync()
    return { refresh: sync, from: () => false, sync, hover() {}, destroy() {} }
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  const wires = new AbortController()
  // A site may fade every colour. Here a colour is set and read in one go, so it must not fade
  canvas.style.setProperty("transition", "none", "important")

  let lines: Line[] = []
  // Everything that follows from the size of the block
  let width = 0, height = 0, base = 28, seam = 3, edge = 20, bleed = 0, dpr = 1
  let narrow = false, rtl = false, arabic = false
  let small = .74, room = 0, start = 0, side = 0, digitX = 0, digitH = 0, digitY = 0, shortest = 0
  let palette: string[] = [], paper = "", print = "", shade = "", corners = 0, rate = 1, bounce = 0
  const stamps = new Map<string, HTMLCanvasElement>()

  // The move in progress: "open" from the whole list, "swap" between two details, "all" back to the list
  let picked = "", kind: "open" | "swap" | "all" = "open", time = 0, length = 0, shift = 0
  let wanted = 0, shown = 0, cut = 0, arrive = 1
  // How visible the details are in the one-line rows of the narrow list, and at the start of the move
  let tags = 1, tags0 = 1
  let hinted = "", hint = "", hintTime = 0
  let origin: number | undefined, waiting = true, ready = false, measured = ""
  let edges: Sweep[] = [{ tone: 0, r: far, x: 0 }], number: Sweep[] = [{ tone: 0, r: far, x: 0 }]

  // ─── Measuring ───

  function colours() {
    const style = getComputedStyle(root), read = (name: string) => {
      canvas.style.color = "var(" + name + ")"
      return getComputedStyle(canvas).color
    }
    palette = ["--ic-base", "--ic-tone-1", "--ic-tone-2", "--ic-tone-3"].map(read)
    paper = read("--ic-paper")
    print = read("--ic-print")
    shade = read("--ic-shade")
    canvas.style.color = ""
    corners = parseFloat(getComputedStyle(list).borderTopLeftRadius) || 0
    // How far this motion style overshoots, read from its own spring
    bounce = clamp(Math.max(1, ...(style.getPropertyValue("--ease-spring").match(/\d*\.?\d+(?=[\s,)])/g) ?? []).map(Number).filter(n => n < 2)) - 1, 0, .3)
    // The agreed timing is the one of the Subtle style, which runs at 0.7
    rate = .7 / (parseFloat(style.getPropertyValue("--kf-speed")) || .7)
  }

  /** Changes with anything that changes the size of the words, such as a font that has just arrived. */
  function sizing() {
    const style = getComputedStyle(list), words = list.textContent ?? ""
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    return [list.offsetWidth, list.offsetHeight, devicePixelRatio, root.dir, ink.font, style.letterSpacing, ink.measureText(words).width, words].join()
  }

  const full = () => height - base
  const opened = (n: number) => full() / n

  /** Sizes are taken from a hidden copy. The rows on the page never change shape for it, so nothing can flash or shift. */
  function measure() {
    const own = [...list.querySelectorAll<HTMLElement>(".ic-row")], titles = [...list.querySelectorAll<HTMLElement>(".ic-head")]
    if (!list.offsetWidth || own.length !== count) return false
    const copy = list.cloneNode(true) as HTMLElement
    copy.querySelector("canvas")?.remove()
    copy.removeAttribute("data-narrow")
    copy.dataset.measure = ""
    copy.setAttribute("aria-hidden", "true")
    copy.style.cssText = `position:absolute;visibility:hidden;margin:0;top:0;left:0;width:${list.offsetWidth}px`
    list.after(copy)
    try { return size(copy, own, titles) } finally { copy.remove() }
  }

  function size(copy: HTMLElement, own: HTMLElement[], titles: HTMLElement[]) {
    const rows = [...copy.querySelectorAll<HTMLElement>(".ic-row")], names = [...copy.querySelectorAll<HTMLElement>(".ic-head")]
    /** Give the list and its copy the same setting. */
    const set = (name: string, value: string) => { for (const el of [copy, list]) el.style.setProperty(name, value) }
    const before = lines, resized = width !== list.offsetWidth || height !== list.offsetHeight
    width = list.offsetWidth
    height = list.offsetHeight
    rtl = root.dir === "rtl"
    arabic = root.closest("[lang]")?.getAttribute("lang")?.startsWith("ar") ?? false
    colours()

    // One width per column, taken from its longest word, so the rows line up in any language
    rows.forEach(row => { delete row.dataset.flat; row.style.removeProperty("--ic-lines") })
    const widest = (selector: string) => Math.ceil(Math.max(0, ...rows.map(row => row.querySelector<HTMLElement>(selector)?.offsetWidth ?? 0)))
    set("--ic-id", widest(".ic-id") + "px")
    // A row may leave a detail out, so every word is placed by its column and not by its order
    const cells = Array<number>(columns.length + 1).fill(0)
    const words = list.querySelectorAll<HTMLElement>(".ic-tail > *")
    copy.querySelectorAll<HTMLElement>(".ic-tail > *").forEach((el, i) => {
      const at = el.dataset.pick ? columns.indexOf(el.dataset.pick.split(":")[0]) : columns.length
      el.style.gridColumn = words[i].style.gridColumn = String(at + 1)
      cells[at] = Math.max(cells[at], Math.ceil(el.offsetWidth))
    })
    set("--ic-cells", cells.filter((cell, i) => cell || i < columns.length).map(cell => cell + "px").join(" "))
    const unit = width / 1296
    base = 28
    side = clamp(36 * unit, 16, 36)
    const tail = Math.max(...rows.map(row => row.querySelector<HTMLElement>(".ic-tail")!.offsetWidth))
    const size = parseFloat(getComputedStyle(copy).fontSize)
    const code = widest(".ic-id") + size * 3
    const tall = Math.min(.752 * full(), 376 * unit)
    const shapes = (slim: boolean) => digits[slim ? arabic ? "slimAr" : "slim" : arabic ? "wideAr" : "wide"]
    const wideOf = (slim: boolean) => Math.max(...Object.values(shapes(slim)).map(([w]) => w)) / 1000
    digitX = 36 * unit
    digitH = tall
    start = digitX + tall * wideOf(false) + 20 * unit
    // Two lines per row as soon as one line would cut a title that is not unusually long
    copy.style.setProperty("--ic-room", "none")
    narrow = width - start - side - tail - code - size < Math.min(widest(".ic-name"), size * 24)
    if (narrow) {
      copy.dataset.narrow = ""
      const slim = width < 600, column = slim ? clamp(width * .315, 92, 124) : width * .34
      digitX = slim ? 10 : 24
      side = slim ? 12 : 22
      if (slim) base = 18
      digitH = Math.min(full() * (slim ? .64 : .7), column / wideOf(slim))
      start = digitX + column + (slim ? 10 : 20)
    }
    const slim = narrow && width < 600
    seam = slim ? 2 : 3
    edge = slim ? 13 : 20
    digitY = (full() - digitH) / 2 - (slim ? 0 : 6)
    small = clamp((narrow ? 13.5 : 14) / size, .7, 1)
    // Text never runs under the next column
    room = Math.floor(narrow ? width - start - side : width - start - side - tail - code - size)
    set("--ic-room", room + "px")
    set("--ic-wide", width / (narrow ? small : 1) + "px")
    // The gutters belong to the page, so shadows may use them
    bleed = Math.min(72, list.getBoundingClientRect().left - root.getBoundingClientRect().left || 0)

    let title = 0, row = 0
    const weights = heads.reduce((sum, head) => sum + (head ? .845 : 1), 0)
    // In a short list the group names stay names, and the rows take the room
    const headH = Math.min(full() * .845 / weights, 44), rowH = (full() - headH * (heads.length - count)) / count
    list.toggleAttribute("data-narrow", narrow)
    if (!narrow) own.forEach(el => { delete el.dataset.flat })
    lines = heads.map((head, i) => {
      const at = head ? title++ : row++, el = (head ? titles : own)[at], from = (head ? names : rows)[at], old = before[i]
      const share = head ? headH : rowH
      const line: Line = old ?? {
        el, head, share, y: 0, h: share, h0: share, h1: share, w: 1, gap: 0, on: false, was: false, last: false, a: 1, a0: 1, s: 0,
        leadH: 0, tailH: 0, tailW: 0, flatH: 0, flatW: 0, firstW: 0, firstH: 0, fullH: 0, short: false,
      }
      Object.assign(line, { el, share, card: undefined })
      if (head) line.leadH = from.offsetHeight
      else {
        line.lead = el.querySelector<HTMLElement>(".ic-lead")!
        line.tail = el.querySelector<HTMLElement>(".ic-tail")!
        const lead = from.querySelector<HTMLElement>(".ic-lead")!, tail = from.querySelector<HTMLElement>(".ic-tail")!
        line.leadH = line.fullH = lead.offsetHeight
        line.tailH = tail.offsetHeight
        line.tailW = tail.offsetWidth
        line.short = false
        el.style.removeProperty("--ic-lines")
        if (narrow) {
          const words = document.createRange(), name = lead.offsetWidth
          words.selectNodeContents(from.querySelector(".ic-name")!)
          // The page may be scaled, so sizes are compared with the row itself
          const scale = lead.getBoundingClientRect().width / (name || 1) || 1
          const all = [...words.getClientRects()], first = all.filter(rect => Math.abs(rect.top - all[0].top) < 4)
          line.firstW = first.length ? (Math.max(...first.map(rect => rect.right)) - Math.min(...first.map(rect => rect.left))) / scale : 0
          line.firstH = parseFloat(getComputedStyle(from.querySelector(".ic-name")!).lineHeight) || 20
        }
      }
      return line
    })
    if (narrow) {
      rows.forEach(el => { el.dataset.flat = "" })
      const word = Math.max(...rows.map(el => el.querySelector<HTMLElement>(".ic-tail")!.offsetWidth))
      set("--ic-flat", Math.floor((width - side * 2 - 12) / small - word) + "px")
      lines.filter(line => !line.head).forEach((line, i) => {
        const lead = rows[i].querySelector<HTMLElement>(".ic-lead")!
        line.flatH = lead.offsetHeight
        line.flatW = lead.offsetWidth
      })
    }
    set("--ic-line", rowH / (narrow ? small : 1) + "px")
    shortest = opened(6)

    const ratio = Math.min(2, devicePixelRatio || 1)
    if (resized || ratio !== dpr || !canvas.width) {
      dpr = ratio
      canvas.width = Math.round((width + bleed * 2) * dpr)
      canvas.height = Math.round((height + 144) * dpr)
      Object.assign(canvas.style, { left: -bleed + "px", top: "-72px", width: width + bleed * 2 + "px", height: height + 144 + "px" })
    }
    stamps.clear()
    list.dataset.ready = ""
    measured = sizing()
    return true
  }

  // ─── What a press starts ───

  function choose(pick: string, instant = reduce.matches) {
    const before = picked, from = origin ?? width * .72
    origin = undefined
    if (pick === before) return
    const lowest = before ? last(lines, line => line.on) : lines.at(-1)
    for (const line of lines) {
      line.h0 = line.h
      line.a0 = line.a
      line.was = line.on
      line.last = line === lowest
    }
    hint = ""
    tags0 = tags
    time = 0
    picked = pick
    arrive = 0
    if (!pick) {
      kind = "all"
      length = 600
      for (const line of lines) { line.h1 = line.share; line.on = false }
      edges.push({ tone: 0, r: 0, x: rtl ? 40 : width - 40 })
    } else {
      const tone = options.tone(pick), n = options.shared(pick)
      kind = before ? "swap" : "open"
      length = before ? 560 : 1000
      lines.forEach((line, i) => {
        line.on = options.lines[i](pick)
        line.h1 = line.on ? opened(n) : 0
      })
      wanted = n
      if (edges.at(-1)!.tone !== tone) edges.push({ tone, r: 0, x: from })
      // After "Show all" the last number may still be closing. It finishes before the next one is cut
      if (!before && !cut) { shown = n; number = [{ tone, r: far, x: 0 }] }
      else if (number.at(-1)!.tone !== tone) number.push({ tone, r: 0, x: from })
    }
    if (instant) finish()
    wake()
    if (running) list.dataset.moving = "rows"
  }

  /** Jump to the end of the move, for reduced motion and after a resize. */
  function finish() {
    const tone = picked ? options.tone(picked) : 0, n = picked ? options.shared(picked) : 1
    let y = 0
    lines.forEach((line, i) => {
      line.on = !!picked && options.lines[i](picked)
      line.h = line.h0 = line.h1 = picked ? line.on ? opened(n) : 0 : line.share
      line.y = y
      y += line.h
      line.w = !picked || line.on ? 1 : 0
      line.gap = 0
    })
    time = length
    edges = [{ tone, r: far, x: 0 }]
    number = [{ tone, r: far, x: 0 }]
    shown = wanted = picked ? n : 0
    cut = shift = picked ? 1 : 0
    arrive = 1
    hinted = hint = ""
    hintTime = 0
  }

  const grow = (sweeps: Sweep[], ms: number) => {
    for (const sweep of sweeps) if (sweep.r < far) {
      sweep.r += ms * (2.2 + sweep.r * .004) * Math.max(.45, width / 1296)
      if (sweep.r > width + 400) sweep.r = far
    }
    sweeps.splice(0, Math.max(0, sweeps.lastIndexOf(last(sweeps, sweep => sweep.r >= far)!)))
  }

  /** The stack of sweeps as stretches of solid colour, left to right. */
  function bands(sweeps: Sweep[]): Band[] {
    const cuts = [0, width]
    for (const { r, x } of sweeps) if (r < far) cuts.push(clamp(x - r, 0, width), clamp(x + r, 0, width))
    cuts.sort((a, b) => a - b)
    const result: Band[] = []
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] - cuts[i - 1] < .01) continue
      const middle = (cuts[i] + cuts[i - 1]) / 2
      const { tone } = last(sweeps, sweep => Math.abs(middle - sweep.x) <= sweep.r) ?? sweeps[0]
      const previous = result.at(-1)
      if (previous?.[2] === tone) previous[1] = cuts[i]
      else result.push([cuts[i - 1], cuts[i], tone])
    }
    return result
  }

  /** Move everything on by `ms`. Returns false once nothing is left to do. */
  function step(ms: number) {
    const done = time >= length
    time = Math.min(length, time + ms)
    grow(edges, ms)
    grow(number, ms)
    if (hint) { hinted = hint; hintTime = clamp(hintTime + ms / 130) }
    else hintTime = clamp(hintTime - ms / 110)
    arrive = clamp(arrive + ms / 170)

    // The words make room for the number, then the number is cut
    if (picked ? kind !== "open" || time > 50 : time > 270) shift = clamp(shift + (picked ? 1 : -1) * ms / (kind === "swap" ? 120 : 250))
    if (kind === "open") {
      if (shown === wanted) cut = Math.max(cut, ramp(270, 480, time))
      else if (!(cut = Math.max(0, cut - ms / 140))) { shown = wanted; number = [{ tone: edges.at(-1)!.tone, r: far, x: 0 }] }
    }
    else if (kind === "swap") {
      if (shown !== wanted) {
        cut = Math.max(0, cut - ms / 140)
        if (!cut && time > 200) { shown = wanted; number = [{ tone: edges.at(-1)!.tone, r: far, x: 0 }] }
      } else cut = Math.min(1, cut + ms / 220)
    } else {
      cut = Math.min(cut, 1 - ramp(50, 270, time))
      if (time >= length) shown = 0
    }

    // Whatever closes hands its height to whatever opens, so the total never changes
    let given = 0, total = 0
    lines.forEach((line, i) => {
      if (line.h1 >= line.h0 - .01) return
      const t = close(kind === "open" ? (time - 250 - i * 16) / 545 : kind === "all" ? time / 540 : (time - 70) / 480)
      line.h = mix(line.h0, line.h1, t)
      given += line.h0 - line.h
      total += line.h0 - line.h1
    })
    const opening = time >= length ? 1 : total ? given / total : 1
    let y = 0, moving = false
    for (const line of lines) {
      if (line.h1 >= line.h0 - .01) line.h = mix(line.h0, line.h1, opening)
      line.y = y
      y += line.h
      const target = line.on ? kind === "open" || line.was ? 1 : ramp(8, 16, line.h)
        : kind === "all" ? line.h > .5 || line === lines.at(-1) ? 1 : 0
        : kind === "open" ? 1 - ramp(20, 130, time) : line.was ? 1 - ramp(20, 110, time) : 0
      line.w = kind === "all" ? target : line.w + clamp(target - line.w, -ms / 70, ms / 70)
      if (line.w !== target) moving = true
    }
    // The seam above a hidden match opens a little while its detail is pointed at
    lines.forEach((line, i) => {
      let match = false
      if (hint && picked && line.on) for (let j = i + 1; j < lines.length && !lines[j].on; j++) match ||= !heads[j] && options.lines[j](hint)
      const to = match ? 1 : 0
      if (line.gap !== to) moving = true
      line.gap = clamp(line.gap + (match ? ms / 130 : -ms / 110))
    })
    return !done || moving || edges.length > 1 || number.length > 1 || arrive < 1
      || shift !== (picked ? 1 : 0) || (picked ? cut < 1 : cut > 0) || hintTime !== (hint ? 1 : 0)
  }

  // ─── Drawing ───

  const snap = (n: number) => Math.round(n * dpr) / dpr

  /** The number as light and shadow only, so any colour can show through it. */
  function stamp(n: number, [wide, path]: Digit, scale: number) {
    const key = String(n), known = stamps.get(key)
    if (known) return known
    // Room around the shape, so the shadow that falls into it has something to fall from
    const pad = 32 * dpr, s = clamp(digitH / 376, .5, 1) * dpr
    const layer = (paint: (c: CanvasRenderingContext2D, shape: Path2D) => void) => {
      const el = document.createElement("canvas")
      el.width = Math.ceil(wide * scale * dpr + pad * 2)
      el.height = Math.ceil(digitH * dpr + pad * 2)
      const c = el.getContext("2d")!, shape = new Path2D()
      shape.addPath(new Path2D(path), new DOMMatrix([scale * dpr, 0, 0, scale * dpr, pad, pad]))
      paint(c, shape)
      return el
    }
    const light = layer((c, shape) => {
      c.fillStyle = "rgb(255 255 255 / .5)"
      c.fill(shape)
      c.globalCompositeOperation = "destination-out"
      c.translate(-1.6 * s, -1.6 * s)
      c.fillStyle = "#000"
      c.fill(shape)
    })
    const outside = layer((c, shape) => {
      c.fillRect(0, 0, c.canvas.width, c.canvas.height)
      c.globalCompositeOperation = "destination-out"
      c.fill(shape)
    })
    const result = layer((c, shape) => {
      c.shadowColor = "rgb(5 16 15 / .5)"
      c.shadowBlur = 10 * s
      c.shadowOffsetX = 6 * s
      c.shadowOffsetY = 8 * s
      c.drawImage(outside, 0, 0)
      c.shadowColor = "transparent"
      c.globalCompositeOperation = "destination-in"
      c.fill(shape)
      c.globalCompositeOperation = "source-over"
      c.drawImage(light, 0, 0)
    })
    stamps.set(key, result)
    return result
  }

  function draw() {
    const swap = kind === "swap", all = kind === "all", resting = time >= length
    const colour = bands(edges)
    const stage = new DOMMatrix([dpr, 0, 0, dpr, Math.round(bleed * dpr), 72 * dpr])
    ink.setTransform(1, 0, 0, 1, 0, 0)
    ink.clearRect(0, 0, canvas.width, canvas.height)
    ink.setTransform(stage)
    // Lines of the whole list lie flat on each other. Their rules fade as the colour comes up between them
    const flat = kind === "open" ? 1 - ramp(20, 130, time) : all ? ramp(150, 430, time) : 0

    const parts = lines.map((line, i) => {
      let below = 0, next = i + 1, lowest = true
      for (; next < lines.length; next++) {
        const other = lines[next]
        if ((other.on && other.h > 1) || (all && (other.was || other.w > .5))) { lowest = false; break }
        below += other.h * (1 - other.w)
      }
      if (!picked) lowest = i === lines.length - 1
      const leaving = !!picked && !line.on
      if (leaving) lowest = line.last
      const rest = lowest
        ? mix(Math.min(edge, seam * (1 - flat) + below), mix(edge, base, ramp(0, 1, 1 - clamp(below / 40))), line.last || !picked ? 1 : ramp(20, kind === "open" ? 130 : 110, time))
        : Math.min(edge, seam * (1 - flat) + below)
      const thick = leaving ? line.w * (line.last ? base : kind === "open" ? 0 : seam)
        : !picked && !line.was && !lowest ? 0 : line.w * Math.max(0, rest)
      const face = Math.max(0, line.h - (lowest || line.w < .01 || thick < .1 ? 0 : Math.min(thick, seam * line.w * (1 - flat))))
      const top = snap(line.y), middle = snap(line.y + face)
      const bottom = snap(line.y + face + thick + (narrow ? 7 : 11) * inOut(line.gap))
      return { line, lowest, thick, face, top, middle, bottom: thick > .1 ? bottom : middle }
    })

    shadows(parts, swap ? 1 - ramp(20, 110, time) : 0)

    ink.save()
    if (corners) {
      // A corner is round only while there is a gap beside it, so rows close up into one block
      const shape = new Path2D(), solid = parts.filter(part => part.line.w > .02 && part.bottom > part.top)
      solid.forEach((part, i) => {
        const above = i ? part.top - solid[i - 1].bottom : far, under = i < solid.length - 1 ? solid[i + 1].top - part.bottom : far
        const r = (gap: number) => clamp(gap, 0, Math.min(corners, (part.bottom - part.top) / 2))
        shape.roundRect(0, part.top, width, part.bottom - part.top, [r(above), r(above), r(under), r(under)])
      })
      ink.clip(shape)
    }
    for (const { line, lowest, top, middle } of parts) {
      if (line.w < .004) continue
      ink.globalAlpha = line.w
      ink.fillStyle = paper
      ink.fillRect(0, top, width, middle - top)
      if (line.head) {
        ink.globalAlpha = line.w * .035
        ink.fillStyle = print
        ink.fillRect(0, top, width, middle - top)
      }
      const rule = .13 * flat * ramp(6, 24, line.h)
      if (rule > .004 && !lowest) {
        ink.globalAlpha = rule * line.w
        ink.fillStyle = print
        ink.fillRect(0, middle - 1, width, 1)
      }
    }
    // The coloured edges lie over the rows that are leaving
    ink.globalAlpha = 1
    for (const { thick, middle, bottom } of parts) {
      if (thick < .1) continue
      for (const [from, to, tone] of colour) {
        ink.fillStyle = palette[tone]
        ink.fillRect(from, middle, to - from, bottom - middle)
      }
      const light = ink.createLinearGradient(0, middle, 0, Math.max(middle + 2.5, bottom))
      light.addColorStop(0, "rgb(255 255 255 / .16)")
      light.addColorStop(Math.min(.8, 2 / Math.max(2.5, bottom - middle)), "rgb(255 255 255 / 0)")
      light.addColorStop(Math.min(.81, 2.1 / Math.max(2.5, bottom - middle)), "rgb(0 0 0 / 0)")
      light.addColorStop(1, `rgb(0 0 0 / ${.05 + .27 * clamp(thick / 20)})`)
      ink.fillStyle = light
      ink.fillRect(0, middle, width, bottom - middle)
    }
    // A match hidden above the first row lifts a lid of its own
    const first = parts.find(part => part.line.on)
    if (first && hintTime && hinted && picked && lines.slice(0, lines.indexOf(first.line)).some((line, i) => !line.head && options.lines[i](hinted))) {
      const lid = snap(9 * inOut(hintTime))
      for (const [from, to, tone] of colour) {
        ink.fillStyle = palette[tone]
        ink.fillRect(from, first.top - lid, to - from, lid)
      }
    }
    if (shown && cut) carve(parts)
    ink.restore()
    text(parts, resting)
  }

  type Part = { line: Line; face: number; top: number; middle: number; bottom: number }

  function shadows(parts: Part[], leaving: number) {
    const runs = (test: (part: Part) => boolean, strength: number) => {
      let run: { top: number; bottom: number; alpha: number } | undefined
      const cast = () => {
        if (!run || run.alpha * strength < .01) return
        const tall = run.bottom - run.top
        for (const [dx, dy, trim, inset, blur, alpha] of narrow && width < 600
          ? [[0, 12, 0, 8, 26, .3], [0, 5, 6, 2, 8, .34]] : [[15, 18, -6, 0, 44, .34], [3.5, 10, 6, 0, 10, .42]]) {
          ink.globalAlpha = run.alpha * strength * alpha
          ink.shadowColor = shade
          ink.shadowBlur = blur * dpr
          // The shape itself is off the canvas, so only its shadow is drawn
          ink.shadowOffsetX = (dx + 9000) * dpr
          ink.shadowOffsetY = dy * dpr
          ink.fillStyle = "#000"
          ink.fillRect(inset - 9000, run.top, width - inset * 2, Math.max(4, tall - trim))
        }
      }
      for (const part of parts) {
        const alpha = ramp(.55, 1, part.line.w) * ramp(3, 14, part.line.h)
        if (!test(part) || alpha < .02) continue
        if (run && part.top - run.bottom < 2) { run.bottom = Math.max(run.bottom, part.bottom); run.alpha = Math.max(run.alpha, alpha) }
        else { cast(); run = { top: part.top, bottom: part.bottom, alpha } }
      }
      cast()
    }
    ink.save()
    // The shadow of rows that leave goes with them, while the rows that stay keep theirs
    if (kind === "open" && picked) leaving = 1 - ramp(20, 130, time)
    if (!picked) runs(() => true, 1)
    else {
      runs(part => part.line.on, 1 - leaving)
      if (leaving) runs(part => part.line.on || part.line.w > .02, leaving)
    }
    ink.restore()
  }

  const digitOf = (n: number): Digit | undefined => digits[narrow && width < 600 ? arabic ? "slimAr" : "slim" : arabic ? "wideAr" : "wide"][n]

  function carve(parts: Part[]) {
    const digit = digitOf(shown)
    if (!digit) return
    const scale = digitH / 1000, wide = digit[0] * scale
    const x = snap(rtl ? width - digitX - wide : digitX), y = snap(digitY)
    const strips = 8, strip = full() / strips
    ink.save()
    ink.beginPath()
    for (const { line, top, middle, bottom } of parts) {
      if (!(line.on || line.was) || line.w < .02) continue
      const end = Math.min(bottom, Math.max(middle, snap(line.y + line.h)))
      if (cut >= 1) ink.rect(x - 4, top, wide + 8, end - top)
      else for (let i = 0; i < strips; i++) {
        const from = Math.max(top, i * strip), to = Math.min(end, i * strip + strip * cut)
        if (to > from) ink.rect(x - 4, from, wide + 8, to - from)
      }
    }
    ink.clip()
    const shape = new Path2D()
    shape.addPath(new Path2D(digit[1]), new DOMMatrix([scale, 0, 0, scale, x, y]))
    for (const [from, to, tone] of bands(number)) {
      if (to < x || from > x + wide) continue
      ink.save()
      ink.beginPath()
      ink.rect(from, 0, to - from, height)
      ink.clip()
      ink.fillStyle = palette[tone]
      ink.fill(shape)
      ink.restore()
    }
    const image = stamp(shown, digit, scale)
    ink.drawImage(image, x - 32, y - 32, image.width / dpr, image.height / dpr)
    ink.restore()
  }

  /** Only transforms and opacity, so the words never cause a layout while they move. */
  function text(parts: Part[], resting: boolean) {
    const n = picked ? options.shared(picked) : 0, target = n ? opened(n) : shortest
    const dir = rtl ? -1 : 1, still = resting && !hintTime
    // The details of all cards come in together, once the tallest card fits
    if (narrow) for (const line of lines) {
      // Six rows leave no room for a second line of the title, so there it ends in dots instead
      const whole = line.fullH + line.tailH + 20, short = line.on ? line.h < whole && (target < whole || (line.short && line.was)) : line.short
      if (line.head) continue
      if (short && line.on) line.leadH = mix(Math.min(line.firstH, line.fullH), line.fullH, ramp(target < whole ? target : line.h0, whole, line.h))
      else if (!short) line.leadH = line.fullH
      if (short === line.short) continue
      line.short = short
      line.el.style.setProperty("--ic-lines", short ? "1" : "2")
    }
    const tallest = narrow ? Math.max(0, ...lines.map(line => line.on ? line.leadH + line.tailH + 6 : 0)) : 0
    // Styles with a spring carry the words a little past their place
    const slide = (s: number) => inOut(s) + bounce * Math.sin(Math.PI * s) * s * s
    tags = kind === "all" ? Math.max(tags0, ramp(420, 600, time)) : kind === "open" ? tags0 * (1 - ramp(20, 130, time)) : 0
    for (const { line, face, top } of parts) {
      const { el, share, h } = line
      const grown = Math.min(share * 2.4, share + (Math.min(target, shortest * 1.3) - share) * .92)
      const big = grown > share ? ramp(share, grown, h) : 0
      // Words appear once their row can hold them, and leave from as visible as they were
      const room = kind !== "swap" ? ramp(share * .55, share * .95, h) : narrow ? ramp(target * .5, target * .74, h) : ramp(target * .32, target * .54, h)
      const alpha = line.a = line.on || kind === "all" ? Math.max(line.a0, room) : line.a0 * (1 - ramp(20, kind === "open" ? 130 : 150, time))
      const middle = (still ? top : line.y) + face / 2
      const place = (part: HTMLElement, x: number, y: number, scale: number, opacity: number) => {
        if (still) { x = snap(x); y = snap(y) }
        part.style.transform = `translate(${(x * dir).toFixed(2)}px,${y.toFixed(2)}px) scale(${scale.toFixed(4)})`
        part.style.opacity = opacity > .995 ? "" : opacity.toFixed(3)
      }
      el.style.visibility = alpha < .01 ? "hidden" : ""
      if (line.head) {
        place(el, 0, middle - line.leadH / 2, 1, alpha)
        continue
      }
      const live = picked ? line.on && h > target * .55 : resting
      el.toggleAttribute("data-live", live)
      if (alpha < .01) continue
      if (line.on || line.was) line.s = shift
      else if (kind === "all") line.s = 0
      if (!narrow) {
        line.lead!.style.clipPath = ""
        const x = mix(side * .55, start, slide(line.s)), scale = mix(small, 1, big)
        place(line.lead!, x, middle - line.leadH * scale / 2, scale, alpha)
        place(line.tail!, -side, middle - line.tailH * scale / 2, scale, alpha)
        continue
      }
      // On a phone a row becomes a card. Its title moves over, the words that will wrap are wiped away behind it,
      // and they come back on the next line as the row grows. The first line never leaves the screen
      const card = line.s >= 1
      if (line.card !== card) {
        line.card = card
        el.toggleAttribute("data-flat", !card)
      }
      const whole = line.leadH + line.tailH + 6
      const space = resting ? Math.max(face, whole) : kind === "all" && line.was ? Math.min(face, mix(whole + 8, line.firstH, ramp(50, 250, time))) : face
      const fitted = clamp(space / (line.firstH * 1.05), small, 1)
      if (card) {
        const y = Math.max(Math.min((space - line.firstH * fitted) / 2, 4), (space - whole) / 2), seen = (space - y) / fitted
        const needs = Math.min(line.on ? tallest : whole, target * .85)
        place(line.lead!, start, middle - space / 2 + y, fitted, alpha)
        line.lead!.style.clipPath = seen < line.leadH ? `inset(0 0 ${(line.leadH - seen).toFixed(1)}px)` : ""
        place(line.tail!, start, middle - space / 2 + y + line.leadH + 6, 1, alpha * (resting ? 1 : ramp(needs * .88, needs, space)))
      } else {
        const scale = mix(small, fitted, inOut(line.s)), cutoff = Math.max(0, line.flatW - (line.short ? Math.max(line.firstW, room) : line.firstW)) * inOut(line.s)
        place(line.lead!, mix(side, start, inOut(line.s)), middle - line.flatH * scale / 2, scale, alpha)
        line.lead!.style.clipPath = cutoff > .5 ? `inset(0 ${rtl ? 0 : cutoff.toFixed(1)}px 0 ${rtl ? cutoff.toFixed(1) : 0}px)` : ""
        place(line.tail!, -side, middle - line.flatH * small / 2, small, alpha * tags)
      }
    }
    const ending = root.querySelector<HTMLElement>(".ic-ending")
    if (ending) {
      const t = 1 - (1 - arrive) ** 4
      ending.style.opacity = t < 1 ? String(.3 + .7 * t) : ""
      ending.style.transform = t < 1 ? `translateY(${9 * (1 - t)}px)` : ""
    }
  }

  // ─── The clock ───

  let running: (() => void) | undefined
  function wake() {
    if (running || !ready) return
    list.dataset.moving = ""
    let before = 0
    const tick = (now: number) => {
      const busy = step(Math.min(48, now - before) * rate)
      before = now
      draw()
      if (!busy) { sleep(); draw() }
    }
    if (drive) {
      // Motion keeps the time in this version. The scene asks for another stretch until it is at rest
      const run = () => {
        before = 0
        const stop = drive(root, 4000, t => { if (running) tick(t * 4000) }, { ease: "linear", exact: true, complete: () => { if (running) { stop(); run() } } })
        running = stop
      }
      running = () => {}
      if (reduce.matches) { finish(); draw(); sleep() } else run()
    } else {
      let frame = requestAnimationFrame(function next(now) {
        before ||= now
        frame = requestAnimationFrame(next)
        tick(now)
      })
      running = () => cancelAnimationFrame(frame)
    }
  }
  function sleep() {
    running?.()
    running = undefined
    delete list.dataset.moving
  }

  let queued = 0
  /** The first cut of a number takes a while on slow phones, so they are prepared one by one while nothing moves. */
  let warming = 0
  function warm() {
    clearTimeout(warming)
    const n = options.numbers.find(n => !stamps.has(String(n)))
    if (!n) return
    warming = window.setTimeout(() => {
      const digit = digitOf(n)
      if (!running && digit) stamp(n, digit, digitH / 1000)
      if (digit) warm()
    }, running ? 400 : 60)
  }

  /** Measure again after the words, the size or the colours changed. */
  function refresh() {
    if (queued) return
    queued = requestAnimationFrame(() => {
      queued = 0
      // A page may change its classes on every scroll. The words are only measured again if that changed their size
      if (ready && measured === sizing()) { colours(); draw(); return }
      const w = width, h = height, b = base
      if (!measure()) return
      const first = !ready
      ready = true
      if (first && waiting) {
        // The whole list first. It opens once it is on screen
        const pick = options.pick()
        picked = ""
        kind = "all"
        length = 600
        finish()
        if (reduce.matches || !pick) { waiting = false; choose(pick, true) }
        else sight.observe(list)
      } else if (first || !running || w !== width || h !== height || b !== base) {
        sleep()
        // It may have missed a press if the rows were not there for a moment
        if (!waiting) choose(options.pick(), true)
        finish()
      }
      draw()
      const next = digitOf(options.numbers[0])
      if (first && next) stamp(options.numbers[0], next, digitH / 1000)
      warm()
    })
  }

  const sight = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || !waiting) return
    waiting = false
    sight.disconnect()
    choose(options.pick())
  }, { threshold: .3 })
  const sizes = new ResizeObserver(() => {
    // Hidden, such as in a closed tab. What is known stays good until it is shown again
    if (!list.offsetWidth) return
    if (width === list.offsetWidth && height === list.offsetHeight) { refresh(); return }
    sleep()
    ready &&= measure()
    if (ready) { finish(); draw(); warm() } else refresh()
  })
  sizes.observe(list)
  const text_ = new MutationObserver(() => { measured = ""; refresh() })
  text_.observe(list, { childList: true, characterData: true, subtree: true })
  document.fonts?.ready.then(refresh)
  document.fonts?.addEventListener("loadingdone", refresh, { signal: wires.signal })
  reduce.addEventListener("change", () => { sleep(); finish(); draw() }, { signal: wires.signal })
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refresh, { signal: wires.signal })
  /** A sharper screen or a zoomed page needs a sharper canvas. */
  const density = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => { refresh(); density() }, { once: true, signal: wires.signal })
  density()
  refresh()

  return {
    refresh,
    /** Where the next colour starts: the middle of the word that was pressed. True if the list had not opened by itself yet. */
    from(el?: HTMLElement) {
      const early = ready && waiting
      if (early) {
        waiting = false
        sight.disconnect()
      }
      if (!el) return early
      const word = (el.querySelector("span") ?? el).getBoundingClientRect(), box = list.getBoundingClientRect()
      origin = clamp((word.left + word.width / 2 - box.left) * width / box.width, 0, width)
      return early
    },
    sync() {
      if (!ready || waiting) return
      choose(options.pick())
    },
    hover(pick: string) {
      if (!ready || waiting) return
      for (const el of list.querySelectorAll<HTMLElement>(".ic-detail")) el.toggleAttribute("data-hint", !!pick && el.dataset.pick === pick)
      if (pick === hint) return
      hint = pick
      if (!reduce.matches) wake()
      else { step(1000); draw() }
    },
    destroy() {
      sleep()
      cancelAnimationFrame(queued)
      clearTimeout(warming)
      wires.abort()
      sight.disconnect()
      sizes.disconnect()
      text_.disconnect()
    },
  }
}

export type Scene = ReturnType<typeof createScene>
