import { bindDrag, definePrimitive, dragThreshold } from "@ui-sdk/core"
import { motion } from "../engine"

const home = { x: 0, y: .6 }
const sources = {
  rain: { x: 0, y: 0 },
  waves: { x: -1, y: 1 },
  embers: { x: 1, y: 1 },
}

type Source = keyof typeof sources
type Point = typeof home
type State = Point & { playing: boolean; dragging: boolean; error: boolean }
export type SoundMix = Record<Source, number>

const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const tau = 2 * Math.PI
// The triangle's corner weights define power, not raw amplitude.
function mix({ x, y }: Point): SoundMix {
  return { rain: 1 - y, waves: (y - x) * .5, embers: (y + x) * .5 }
}

function describe(state: State) {
  const levels = mix(state)
  const rain = Math.round(levels.rain * 100)
  const waves = Math.min(100 - rain, Math.round(levels.waves * 100))
  const embers = 100 - rain - waves
  return {
    rain: rain + "%", waves: waves + "%", embers: embers + "%",
    description: `Rain ${rain}%, waves ${waves}%, embers ${embers}%`,
    message: state.error ? "Audio unavailable in this browser" : "",
  }
}

// Build independent stereo beds on the first Play. Smooth noise gives shore
// and fire their weight. Short resonances above the noise form drops and pops.
function texture(context: AudioContext, kind: Source) {
  const rate = 24000
  const seconds = kind === "waves" ? 15 : kind === "rain" ? 7 : 9
  const length = seconds * rate
  const buffer = context.createBuffer(2, length, rate)
  const noise = () => Math.random() * 2 - 1
  for (let side = 0; side < 2; side++) {
    const samples = buffer.getChannelData(side)
    let low = 0, mid = 0
    for (let i = 0; i < length; i++) {
      const white = noise()
      low += (white - low) * .025
      mid += (white - mid) * .24
      if (kind === "rain") samples[i] = .32 * mid + .08 * white
      else if (kind === "embers") samples[i] = 1.45 * low + .07 * mid
      else {
        const t = tau * i / length
        const surf = .54 + .34 * Math.sin(2 * t + side * .15) + .12 * Math.sin(5 * t)
        samples[i] = (1.9 * low + .26 * mid * surf) * surf
      }
    }
    const rain = kind === "rain"
    if (kind === "waves") continue
    for (let i = 0; i < seconds * (rain ? 63 : 13); i++) {
      const start = Math.floor(Math.random() * length)
      const pitch = (rain ? 780 + Math.random() * 2200 : 130 + Math.random() * 650) * tau / rate
      const decay = (rain ? 48 : 16) + Math.random() * (rain ? 180 : 120)
      const strength = (rain ? .15 : .58) * Math.random() ** 2
      for (let j = 0; j < decay * 6; j++) {
        const tone = Math.sin(pitch * j) + (rain ? .45 : .92) * noise()
        samples[(start + j) % length] += tone * strength * Math.exp(-j / decay)
      }
    }
  }
  return buffer
}

function sound(volume: number) {
  const context = new AudioContext()
  const master = context.createGain()
  const meter = context.createAnalyser()
  meter.fftSize = 256
  const samples = new Float32Array(meter.fftSize)
  master.gain.value = 0
  master.connect(meter).connect(context.destination)
  const tracks = (Object.keys(sources) as Source[]).map(kind => {
    const source = context.createBufferSource()
    source.buffer = texture(context, kind)
    source.loop = true
    const gain = context.createGain()
    gain.gain.value = 0
    source.connect(gain).connect(master)
    source.start()
    return { kind, source, gain: gain.gain }
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    balance(levels: SoundMix) {
      for (const { kind, gain } of tracks) gain.setTargetAtTime(Math.sqrt(levels[kind]), context.currentTime, .055)
    },
    play() {
      clearTimeout(timer)
      const resume = context.resume()
      master.gain.setTargetAtTime(volume, context.currentTime, .08)
      return resume
    },
    pause(immediate = false) {
      clearTimeout(timer)
      master.gain.cancelScheduledValues(context.currentTime)
      if (immediate) {
        master.gain.setValueAtTime(0, context.currentTime)
        void context.suspend()
      } else {
        master.gain.setTargetAtTime(0, context.currentTime, .035)
        timer = setTimeout(() => void context.suspend(), 250)
      }
    },
    level() {
      meter.getFloatTimeDomainData(samples)
      let energy = 0
      for (const sample of samples) energy += sample * sample
      return clamp(23 * Math.sqrt(energy / samples.length))
    },
    destroy() {
      clearTimeout(timer)
      for (const track of tracks) track.source.stop()
      master.disconnect()
      void context.close()
    },
  }
}

const spanX = .345, spanY = .48, upper = .225
const lights = [
  { kind: "rain", x: .38, y: -.33, color: "#1df5b5", bright: "#91ffea", deep: "#087763" },
  { kind: "waves", x: -.31, y: .76, color: "#386aff", bright: "#89ccff", deep: "#3521f4" },
  { kind: "embers", x: 1.30, y: .74, color: "#ff4e19", bright: "#ffbb56", deep: "#eb2016" },
] as const

// Three sheets share a knot at the bead. Each filament traces a slightly
// different depth on its sheet. Their overlapping folds catch the light.
function paint(c: CanvasRenderingContext2D, w: number, h: number, point: Point, tension: number, time: number, energy: number, count: number) {
  const x = w * (.5 + point.x * spanX), y = h * (upper + point.y * spanY)
  const levels = mix(point)
  const size = Math.min(w * .85, h)
  c.globalCompositeOperation = "source-over"
  c.fillStyle = "#05070d"
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = "lighter"

  function glow(x: number, y: number, radius: number, color: string, intensity: number) {
    const ink = c.createRadialGradient(x, y, 0, x, y, radius)
    ink.addColorStop(0, color)
    ink.addColorStop(1, color + "00")
    c.fillStyle = ink
    c.globalAlpha = intensity
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  for (const [i, source] of lights.entries()) {
    const dx = source.x * w - x, dy = source.y * h - y
    const length = Math.hypot(dx, dy)
    const amount = Math.sqrt(clamp(levels[source.kind]))
    const phase = (i * 1.9 + time * (.44 + .11 * i)) * (i === 1 ? -1 : 1)
    const spread = size * (.115 + amount * .25 + energy * .04 + tension * .06)
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(dy, dx))
    glow(.25 * length, 0, size * .52, source.deep, .16 + .33 * amount)
    glow(.44 * length, 0, size * .39, source.color, .08 + .16 * amount)
    const ink = c.createLinearGradient(0, 0, length, 0)
    ink.addColorStop(0, source.bright)
    ink.addColorStop(.2, source.color)
    ink.addColorStop(.64, source.deep)
    ink.addColorStop(.98, source.deep + "00")
    c.strokeStyle = ink
    for (let j = 0; j < count; j++) {
      const k = (j / (count - 1) - .5) * 2
      const filament = phase + k * 2.45
      c.lineWidth = j % 11 === 0 ? 1.1 : .72
      c.globalAlpha = (.09 + .33 * amount) * (.5 + .5 * Math.cos(k * 2.6))
      c.beginPath()
      for (let step = 0; step <= 44; step++) {
        const u = step / 44
        const width = Math.tanh(u * 5.4) * spread
        const ribbon = Math.sin(6 * u + filament) * .51 + Math.sin(u * 9.4 - k * 4 + phase) * .21
        const twist = Math.cos(5 * u + phase * .71 + k) * .34 + k * (.54 + .32 * Math.sin(phase * .6 - u * 7))
        c.lineTo(u * length, width * (ribbon + twist + .09 * Math.sin(k * 10 + u * 5 - phase)))
      }
      c.stroke()
    }
    c.restore()
  }
  glow(x, y, .16 * size, "#fff3ea", .2 + .16 * energy)
  c.globalAlpha = 1
  c.globalCompositeOperation = "source-over"
}

type Pose = Point & { tension: number }
// Keep the glass inside the field even at the peak of the playful spring.
function limitPose(x: number, y: number, tension: number): Pose {
  return { x: clamp(x, -1.06, 1.06), y: clamp(y, -.02, 1.04), tension }
}

function field(el: HTMLElement, state: State, level: () => number) {
  const canvas = el.querySelector("canvas")!
  const ctx = canvas.getContext("2d", { alpha: false })!
  const density = el.closest("[data-kf-sound-density]")?.getAttribute("data-kf-sound-density")
  const count = density === "Fine" ? 52 : density === "Dense" ? 168 : 130
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let width = 0, height = 0, frame = 0, last = 0, time = 0, energy = 0
  let playing = false, settling = false
  let stop: (() => void) | undefined
  let pose: Pose = { x: state.x, y: state.y, tension: 0 }

  function render(now: number) {
    frame = 0
    if (!width || !height) return
    if (settling) {
      const style = getComputedStyle(el)
      pose = limitPose(
        Number(style.getPropertyValue("--kf-sf-x")),
        Number(style.getPropertyValue("--kf-sf-y")),
        Number(style.getPropertyValue("--kf-sf-t")),
      )
      settling = el.getAnimations().length > 0
    }
    if (playing && !reduced.matches) {
      time += Math.min(64, now - (last || now)) / 1000
      last = now
      energy += (level() - energy) * .19
      wake()
    } else last = energy = 0
    paint(ctx, width, height, pose, pose.tension, time, energy, count)
    if (settling) wake()
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const dpr = Math.min(devicePixelRatio, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    wake()
  }
  function write(p: Pose) {
    el.style.setProperty("--kf-sf-x", String(p.x))
    el.style.setProperty("--kf-sf-y", String(p.y))
    el.style.setProperty("--kf-sf-t", String(p.tension))
    wake()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(el)
  reduced.addEventListener("change", wake)
  write(pose)
  resize()
  return {
    pose: () => pose,
    play(on: boolean) { playing = on; wake() },
    move(s: State) {
      stop?.()
      const goal = { x: s.x, y: s.y, tension: Number(s.dragging) }
      const direct = s.dragging || reduced.matches
      el.style.transitionProperty = direct || motion ? "none" : ""
      settling = !direct && !motion
      if (direct || !motion) {
        if (direct) pose = goal
        write(goal)
        return
      }
      const start = pose
      stop = motion(el, 520, (p) => {
        pose = limitPose(
          start.x + (goal.x - start.x) * p,
          start.y + (goal.y - start.y) * p,
          start.tension + (goal.tension - start.tension) * p,
        )
        write(pose)
      })
    },
    destroy() {
      stop?.()
      observer.disconnect()
      reduced.removeEventListener("change", wake)
      cancelAnimationFrame(frame)
    },
  }
}

export const soundField = definePrimitive({
  name: "sound-field",
  state: (): State => ({ ...home, playing: false, dragging: false, error: false }),
  controlled: ["x", "y"],
  api: (context) => {
    const { store } = context
    let art: ReturnType<typeof field> | undefined
    let audio: ReturnType<typeof sound> | undefined
    let cancel: (() => void) | undefined
    let initial = home, blend = home, volume = .24
    let version = 0

    function update(point: Point, dragging = false) {
      const y = clamp(point.y)
      const x = clamp(point.x, -y, y)
      store.set({ x, y, dragging })
      const state = store.get()
      art?.move(state)
      const levels = mix(state)
      audio?.balance(levels)
      if (!dragging) context.element("root")?.dispatchEvent(new CustomEvent<SoundMix>("sound-field:mix", { bubbles: true, detail: levels }))
    }
    function pause(immediate = false) {
      version++
      audio?.pause(immediate)
      store.set({ playing: false })
      art?.play(false)
    }
    async function toggle() {
      if (store.get().playing) return pause()
      if (document.hidden) return
      const id = ++version
      try {
        audio ??= sound(volume)
        audio.balance(mix(store.get()))
        store.set({ playing: true, error: false })
        art?.play(true)
        await audio.play()
      } catch {
        if (id !== version) return
        pause(true)
        store.set({ error: true })
      }
    }
    return {
      toggle,
      mount(el: HTMLElement) {
        const preset = el.closest("[data-kf-sound-mix]")?.getAttribute("data-kf-sound-mix")
        const output = el.closest("[data-kf-sound-volume]")?.getAttribute("data-kf-sound-volume")
        initial = preset === "Rainfall" ? { x: 0, y: .2 }
          : preset === "Coast" ? { x: -.7, y: .9 }
          : preset === "Campfire" ? { x: .7, y: .9 } : home
        blend = initial
        volume = output === "Quiet" ? .12 : output === "Full" ? .36 : .24
        if (initial !== home) store.set(initial)
        art = field(el, store.get(), () => audio?.level() ?? 0)
        const hide = () => { if (el.ownerDocument.hidden) pause(true) }
        const leave = () => pause(true)
        el.ownerDocument.addEventListener("visibilitychange", hide)
        window.addEventListener("pagehide", leave)
        return () => {
          version++
          el.ownerDocument.removeEventListener("visibilitychange", hide)
          window.removeEventListener("pagehide", leave)
          cancel?.()
          art?.destroy()
          art = undefined
          audio?.destroy()
          audio = undefined
        }
      },
      solo(key: string) {
        const { x, y } = store.get()
        const levels = mix({ x, y })
        if (Math.max(...Object.values(levels)) < .999) blend = { x, y }
        update(levels[key as Source] > .999 ? blend : sources[key as Source])
      },
      drag(e: PointerEvent, el: HTMLElement) {
        if (!e.isPrimary || e.button !== 0 || !art) return
        cancel?.()
        const initial = store.get()
        const rect = el.getBoundingClientRect()
        const point = (x: number, y: number) => ({
          x: ((x - rect.left) / rect.width - .5) / spanX,
          y: ((y - rect.top) / rect.height - upper) / spanY,
        })
        const from = art.pose()
        const down = point(e.clientX, e.clientY)
        const near = Math.hypot((down.x - from.x) * rect.width * spanX, (down.y - from.y) * rect.height * spanY) < 38
        const offset = near ? { x: from.x - down.x, y: from.y - down.y } : { x: 0, y: 0 }
        cancel = bindDrag(el, e, {
          threshold: dragThreshold, cancelOnEscape: true,
          onMove: ({ x, y }) => {
            const cursor = point(x, y)
            update({ x: cursor.x + offset.x, y: cursor.y + offset.y }, true)
          },
          onEnd: (_, canceled) => {
            cancel = undefined
            if (canceled) update(initial)
            else if (store.get().dragging) update(store.get())
            else if (!near) update(down)
          },
        })
      },
      keydown(e: KeyboardEvent) {
        const step = e.shiftKey ? .2 : .05
        const { x, y } = store.get()
        if (e.key === "Home") update(initial)
        else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          update({ x, y: y + (e.key === "ArrowUp" ? -step : step) })
        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          const next = x + (e.key === "ArrowLeft" ? -step : step)
          update({ x: next, y: Math.max(y, Math.abs(next)) })
        } else return
        e.preventDefault()
      },
    }
  },
  slots: slot => ({
    root: slot<{}, ReturnType<typeof describe>>({
      state: describe,
      // Bind after the field and its configured ancestors are connected.
      bind: (el, { api }) => api.mount(el.querySelector<HTMLElement>(".sf-field")!),
      attrs: s => ({
        "data-kf-engine": motion ? "motion" : undefined,
        "data-playing": s.playing ? "" : undefined,
        "data-dragging": s.dragging ? "" : undefined,
      }),
    }),
    field: slot({
      role: "slider", focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"],
      attrs: s => ({
        tabindex: "0", "aria-label": "Sound mix",
        "aria-description": "Up for rain, left for waves and right for embers. Home resets the mix.",
        "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round((s.x + 1) * 50)),
        "aria-valuetext": describe(s).description,
      }),
      on: {
        pointerdown: (e, { api, el }) => api.drag(e, el!),
        keydown: (e, { api }) => api.keydown(e),
      },
    }),
    source: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (s, { key }) => ({
        type: "button", "data-source": key, "aria-pressed": String(mix(s)[key as Source] > .999),
        "aria-label": "Solo " + key + ", " + describe(s)[key as Source],
        "aria-description": "Press again to return to the previous mix.",
      }),
      press: ({ api, key }) => api.solo(key),
    }),
    play: slot({
      attrs: s => ({ type: "button", "aria-label": s.playing ? "Pause sound" : "Play sound", "aria-pressed": String(s.playing) }),
      press: ({ api }) => void api.toggle(),
    }),
  }),
  agent: { actions: ["solo"] },
})
