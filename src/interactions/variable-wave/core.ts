import { bindDrag, definePrimitive, dragThreshold } from "@ui-sdk/core"
import { motion } from "../engine"

type Beat = { at: number; index: number; lift: number; lean: number; length: number }
type State = {
  word: string; take: Beat[]; recording: boolean; playing: boolean; notice: string
  direction: string; delay: number; lift: number
}
const seed = "Boing"
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const wordOf = (word: string) => word.trim() || seed
const split = (word: string) => Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word), (v) => v.segment)
const shortWord = (word: string) => split(word).slice(0, 12).join("")
const duration = (take: Beat[]) => Math.max(...take.map((beat) => beat.at + beat.length))
const short = (n: number) => Math.round(n * 1000) / 1000
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")

function score(s: State) {
  const letters = split(wordOf(s.word))
  const order = (i: number) => s.direction === "Reverse" ? letters.length - 1 - i
    : s.direction === "Center out" ? Math.floor(Math.abs(i - (letters.length - 1) / 2)) : i
  const take = s.take.length ? s.take : letters.map((_, i) => ({
    at: order(i) * s.delay, index: i, lift: (.76 + .22 * Math.cos(i * 2.2)) * s.lift,
    lean: s.direction === "Reverse" || (s.direction === "Center out" && i < (letters.length - 1) / 2) ? -.65 : .65,
    length: 740,
  }))
  return {
    letters, take, rhythm: take.length + (take.length === 1 ? " beat" : " beats"),
    label: s.notice || (s.recording ? "Recording" : s.playing ? "Playing" : s.take.length ? "Recorded" : "Drag across the letters"),
  }
}

// One model feeds pointer feedback, replay and the exported CSS. Each strike
// compresses the baseline, lifts and changes weight, then returns to rest.
function pose(t: number, beats: Beat[]) {
  let lift = 0, lean = 0, change = 0
  for (const b of beats) {
    const x = (t - b.at) / b.length
    if (x <= 0 || x >= 1) continue
    const bell = (at: number, width: number) => Math.exp(-(((x - at) / width) ** 2))
    const arc = bell(.34, .194) - .22 * bell(.081, .069) - .13 * bell(.665, .11)
    lift += b.lift * arc
    lean += b.lean * arc
    change += Math.abs(b.lift) * arc
  }
  lift = clamp(lift, -1, 1)
  const weight = Math.round(clamp(820 - 620 * change, 120, 900))
  const transform = "translateY(" + short(-lift * 23) + "%) rotate(" + short(clamp(-lean * 11, -14, 14)) +
    "deg) scale(" + short(1 - lift * .15) + "," + short(1 + lift * .39) + ")"
  return { transform, fontWeight: String(weight) }
}

function frames(beats: Beat[], length: number) {
  const times = new Set([0, length])
  for (const b of beats) {
    for (let step = 0; step <= 24; step++) times.add(b.at + b.length * step / 24)
  }
  return [...times].sort((a, b) => a - b).map((t) => ({ offset: t / length, ...pose(t, beats) }))
}

// Export a portable document. The Latin variable font and its licence travel
// with the file so the drawing works offline, without a script or a CDN.
async function documentFor(state: State, fit: number, speed: number, ink: string, paper: string) {
  const { letters, take } = score(state)
  const [font, license] = await Promise.all([fetch("/demo/type/inter.woff2"), fetch("/demo/type/inter-license.txt")])
  if (!font.ok || !license.ok) throw new Error("Font unavailable")
  const binary = new Uint8Array(await font.arrayBuffer())
  let raw = ""
  for (const byte of binary) raw += String.fromCharCode(byte)
  const length = duration(take)
  const output = [
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>' + escape(wordOf(state.word)) + '</title><style>',
    '/* ' + await license.text() + ' */',
    '@font-face{font-family:Wave;src:url(data:font/woff2;base64,' + btoa(raw) + ') format("woff2");font-weight:100 900}',
    'body{margin:0;min-height:100svh;display:grid;place-items:center;background:' + paper + ';color:' + ink + '}',
    '.wave{display:flex;white-space:pre;font:820 min(' + fit + 'vw,38vh)/1 Wave,system-ui,sans-serif;letter-spacing:-.048em}',
    '.wave span{position:relative;display:grid;place-items:center}.wave span::before{content:attr(data-glyph);visibility:hidden}',
    '.wave i{position:absolute;font-style:normal;transform-origin:50% 65%;animation-duration:' + Math.round(length * speed) + 'ms;animation-timing-function:linear;animation-delay:180ms}',
  ]
  letters.forEach((_, i) => {
    const hits = take.filter((b) => b.index === i)
    if (!hits.length) return
    output.push('.wave span:nth-child(' + (i + 1) + ') i{animation-name:wave' + i + '}', '@keyframes wave' + i + '{')
    for (const f of frames(hits, length)) {
      output.push(short(f.offset * 100) + '%{transform:' + f.transform + ';font-weight:' + f.fontWeight + '}')
    }
    output.push('}')
  })
  output.push('@media(prefers-reduced-motion:reduce){.wave i{animation:none}}', '</style><body>',
    '<div class="wave" role="img" aria-label="' + escape(wordOf(state.word)) + '">' +
    letters.map((v) => '<span aria-hidden="true" data-glyph="' + escape(v) + '"><i>' + escape(v) + '</i></span>').join("") +
    '</div></body></html>')
  return output.join("\n")
}

export const variableWave = definePrimitive({
  name: "variable-wave",
  state: (): State => ({ word: seed, take: [], recording: false, playing: false, notice: "", direction: "Forward", delay: 88, lift: 1 }),
  controlled: ["word", "take"],
  api: (context) => {
    const { store } = context
    let stop: (() => void) | undefined
    let before = -1, lastTime = 0, started = 0, fit = 28, raf = 0
    let removeMessage: ReturnType<typeof setTimeout> | undefined
    let live = true
    const running = new Map<number, { cancel: () => void }>()
    const glyphs = () => Array.from(context.element("word")?.querySelectorAll("i") ?? [])
    const speed = () => Number(getComputedStyle(context.element("root")!).getPropertyValue("--kf-speed")) || 1
    function pause() {
      for (const player of running.values()) player.cancel()
      running.clear()
      store.set({ playing: false })
    }
    context.onDestroy(() => {
      live = false
      stop?.()
      clearTimeout(removeMessage)
      cancelAnimationFrame(raf)
      for (const player of running.values()) player.cancel()
    })
    function notify(notice: string) {
      clearTimeout(removeMessage)
      store.set({ notice })
      removeMessage = setTimeout(() => store.set({ notice: "" }), 1800)
    }
    function size() {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const line = context.element("word")?.firstElementChild as HTMLElement | null
        if (!line || !line.offsetWidth) return
        const em = line.getBoundingClientRect().width / parseFloat(getComputedStyle(line).fontSize)
        fit = short(Math.min(36, 83 / (em + .08)))
        line.style.setProperty("--vw-size", fit + "cqw")
      })
    }
    function animate(el: HTMLElement, beats: Beat[], length: number, rate: number) {
      const i = beats[0].index
      running.get(i)?.cancel()
      if (motion && !reduced()) {
        const clear = () => {
          el.style.removeProperty("transform")
          el.style.removeProperty("font-weight")
        }
        const end = motion(el, length * rate, (t) => {
          Object.assign(el.style, pose(t * length, beats))
        }, {
          exact: true,
          complete: () => {
            clear()
            running.delete(i)
            if (!running.size && live) store.set({ playing: false })
          },
        })
        running.set(i, { cancel: () => { end(); clear() } })
        return
      }
      const player = el.animate(reduced() ? [{ opacity: 1 }, { opacity: .47 }, { opacity: 1 }] : frames(beats, length),
        { duration: reduced() ? 180 : length * rate, easing: "linear" })
      running.set(i, player)
      player.onfinish = () => {
        if (running.get(i) !== player) return
        running.delete(i)
        if (!running.size && live) store.set({ playing: false })
      }
    }
    function play() {
      if (store.get().recording) return
      pause()
      before = -1
      const { take } = score(store.get())
      const length = duration(take), rate = store.get().take.length ? 1 : speed()
      store.set({ playing: true, notice: "" })
      glyphs().forEach((el, i) => {
        const hits = take.filter((b) => b.index === i)
        if (hits.length) animate(el, hits, length, rate)
      })
    }
    function pulse(index: number, lift: number, lean: number, now: number, capture: boolean) {
      const el = glyphs()[index]
      if (!el || index === before) return
      const rate = speed()
      const length = Math.round((760 - clamp(Math.abs(lean), 0, 1) * 225) * rate)
      const beat = { index, at: Math.round(now - started), lift: short(lift * store.get().lift), lean: short(lean), length }
      if (capture) {
        const prior = store.get().take
        if (beat.at > 6000 || prior.length >= 64) { notify("Take full"); return }
        store.set({ take: [...prior, beat] })
      }
      animate(el, [{ ...beat, at: 0 }], length, 1)
      before = index
      lastTime = now
    }
    function point(x: number, y: number, capture: boolean) {
      const letters = glyphs()
      if (!letters.length) return
      const boxes = letters.map((el) => el.parentElement!.getBoundingClientRect())
      const hit = boxes.findIndex((box) => x < box.right)
      const index = hit < 0 ? boxes.length - 1 : hit
      if (index === before) return
      const box = boxes[index]
      const lift = clamp(1 - (y - box.top) / box.height, -.35, 1)
      const now = performance.now()
      const direction = before === -1 || index > before ? 1 : -1
      const lean = direction * clamp(92 / Math.max(1, now - lastTime), .28, 1)
      const begin = before === -1 ? index : before + direction
      for (let i = begin; i !== index + direction; i += direction) {
        pulse(i, .33 + .74 * lift, lean, now, capture)
      }
    }
    return {
      play, size,
      mount(el: HTMLElement) {
        const option = (name: string) => el.closest("[" + name + "]")?.getAttribute(name)
        const delay = Number(option("data-kf-wave-delay") ?? 88)
        const lift = Number(option("data-kf-wave-lift") ?? 100)
        store.set({
          word: shortWord(option("data-kf-wave-word") ?? seed),
          direction: option("data-kf-wave-direction") ?? "Forward",
          delay: Number.isFinite(delay) ? clamp(delay, 0, 200) : 88,
          lift: Number.isFinite(lift) ? clamp(lift, 20, 130) / 100 : 1,
        })
        size()
        void document.fonts.ready.then(() => { if (live) size() })
      },
      edit(input: HTMLInputElement) {
        pause()
        before = -1
        const word = shortWord(input.value)
        if (word !== input.value) input.value = word
        store.set({ word, take: [], notice: "" })
        size()
      },
      enter(e: PointerEvent) {
        if (e.pointerType !== "mouse" || e.buttons || store.get().playing || store.get().recording) return
        point(e.clientX, e.clientY, false)
      },
      leave() { if (!store.get().recording) before = -1 },
      drag(e: PointerEvent, el: HTMLElement) {
        if (e.button !== 0 || !e.isPrimary || store.get().recording) return
        const backup = store.get().take
        stop = bindDrag(el, e, {
          threshold: dragThreshold, cancelOnEscape: true,
          onMove: ({ x, y }) => {
            if (!store.get().recording) {
              pause()
              before = -1
              started = performance.now()
              store.set({ recording: true, take: [], notice: "" })
              point(e.clientX, e.clientY, true)
            }
            point(x, y, true)
          },
          onEnd: (_e, canceled) => {
            stop = undefined
            if (!store.get().recording) return
            if (canceled) pause()
            store.set({ recording: false, take: canceled ? backup : store.get().take })
            before = -1
          },
        })
      },
      key(e: KeyboardEvent) {
        if (e.key === "Escape" && !store.get().recording) {
          pause()
          store.set({ take: [] })
          before = -1
          return
        }
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
        e.preventDefault()
        const now = performance.now()
        const step = e.key === "ArrowLeft" ? -1 : 1
        const n = glyphs().length
        if (store.get().playing || now - lastTime > 1250 || !store.get().take.length || now - started > 6000) {
          pause()
          started = now
          before = -1
          store.set({ take: [] })
        }
        const i = before < 0 ? (step === 1 ? 0 : n - 1) : (before + n + step) % n
        pulse(i, e.shiftKey ? .42 : .93, step * .74, now, true)
      },
      reset() {
        pause()
        before = -1
        store.set({ take: [], notice: "" })
      },
      async download() {
        try {
          const { color, backgroundColor } = getComputedStyle(context.element("root")!)
          const html = await documentFor(store.get(), fit, store.get().take.length ? 1 : speed(), color, backgroundColor)
          if (!live) return
          const a = document.createElement("a")
          a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }))
          a.download = "variable-wave.html"
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 1500)
        } catch {
          if (live) notify("Couldn’t load the font")
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof score>>({
      state: score,
      bind: (el, { api }) => api.mount(el),
      attrs: (s) => ({
        "data-kf-engine": motion ? "motion" : undefined,
        "data-recording": s.recording ? "" : undefined, "data-playing": s.playing ? "" : undefined,
        "data-take": s.take.length ? "" : undefined,
      }),
    }),
    edit: slot({
      attrs: (s) => ({ value: s.word, type: "text", "aria-label": "Edit word", placeholder: seed, autocomplete: "off", spellcheck: "false" }),
      on: { input: (e, { api }) => { if (!(e as InputEvent).isComposing) api.edit(e.target as HTMLInputElement) } },
    }),
    word: slot({
      attrs: (s) => ({ type: "button", "aria-label": "Play " + wordOf(s.word), "aria-description": "Use the left and right arrow keys to record a rhythm." }),
      press: ({ api }) => api.play(),
      on: {
        pointermove: (e, { api }) => api.enter(e),
        pointerleave: (_, { api }) => api.leave(),
        pointerdown: (e, { el, api }) => api.drag(e, el!),
        keydown: (e, { api }) => api.key(e),
      },
    }),
    replay: slot({ attrs: () => ({ type: "button", "aria-label": "Replay wave" }), press: ({ api }) => api.play() }),
    clear: slot({ attrs: () => ({ type: "button", "aria-label": "Discard recording" }), press: ({ api }) => api.reset() }),
    download: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => api.download() }),
  }),
  agent: { actions: ["play", "reset"] },
})
