import { bindDrag, definePrimitive, dragThreshold } from "@ui-sdk/core"
import { motion } from "../engine"

// Listen for this bubbling event on the host to deliver a message after the grace period.
export const sendEvent = "rewind-send:send"
export type SendDetail = { text: string }
export const undoSeconds = 7
const draftLimit = 180

type State = {
  draft: string
  last: string
  phase: "editing" | "queued" | "rewinding"
  remaining: number
}

const unit = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => n * n * (3 - 2 * n)

// Measure the browser's actual line breaks and clusters on both sides of the transfer.
// The only generated nodes are the temporary, inert glyphs in the animation layer.
function messageWave(root: HTMLElement, seconds: number) {
  const pixels = Number(root.closest("[data-kf-rewind-arc]")?.getAttribute("data-kf-rewind-arc") || 26)
  const arcHeight = Number.isFinite(pixels) ? Math.max(0, Math.min(52, pixels)) : 26
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const layer = find(".rw-wave")
  const source = find(".rw-mirror")
  const target = find(".rw-copy")
  const bubble = find(".rw-bubble")
  const fill = find(".rw-fill")
  const editor = find(".rw-editor")
  const grace = find(".rw-grace")
  const thread = find(".rw-thread")
  const bead = find(".rw-bead")
  const field = find(".rw-field") as HTMLTextAreaElement
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const clusters = new Intl.Segmenter(undefined, { granularity: "grapheme" })
  type Letter = { el: HTMLElement; x: number; y: number; dx: number; dy: number }
  let letters: Letter[] = []
  let clearance = 0
  let lift = 0

  function measure() {
    const text = source.textContent ?? ""
    const from = source.firstChild
    const to = target.firstChild
    clearance = bubble.offsetHeight + 16
    if (!from || !to || text !== target.textContent || reduced.matches) return
    const origin = layer.getBoundingClientRect()
    const scale = origin.width / layer.offsetWidth
    const segment = root.ownerDocument.createRange()
    const fragment = root.ownerDocument.createDocumentFragment()
    const next = []
    for (const { segment: value, index } of clusters.segment(text)) {
      if (!value.trim()) continue
      segment.setStart(from, index)
      segment.setEnd(from, index + value.length)
      const a = segment.getBoundingClientRect()
      segment.setStart(to, index)
      segment.setEnd(to, index + value.length)
      const b = segment.getBoundingClientRect()
      const el = root.ownerDocument.createElement("span")
      el.textContent = value
      fragment.append(el)
      next.push({
        el, x: (a.left - origin.left) / scale, y: (a.top - origin.top) / scale,
        dx: (b.left - a.left) / scale, dy: (b.top - a.top) / scale,
      })
    }
    layer.replaceChildren(fragment)
    letters = next
  }

  function paint(progress: number, sent = false, height = lift) {
    const p = reduced.matches ? Number(progress >= .5) : progress
    const rise = smooth(unit(p * 1.8))
    const berth = smooth(unit((p - .12) / .68))
    lift = sent ? 1 : reduced.matches ? p : height
    root.style.setProperty("--rw-lift", lift * clearance + "px")
    editor.style.opacity = String(1 - rise)
    grace.style.setProperty("--rw-charge", String(smooth(unit((p - .48) / .35))))
    fill.style.opacity = String(berth)
    fill.style.transform = "scale(" + (.32 + .68 * berth) + "," + (.55 + .45 * berth) + ")"
    target.style.opacity = p === 1 ? "1" : "0"
    source.style.opacity = reduced.matches && p === 0 ? "1" : "0"
    layer.style.visibility = p === 1 || reduced.matches ? "hidden" : "visible"
    if (p === 1 || reduced.matches) return
    for (let i = 0; i < letters.length; i++) {
      const { el, x, y, dx, dy } = letters[i]
      const delay = .43 * (1 - i / Math.max(1, letters.length - 1))
      const t = smooth(unit((p - delay) / .57))
      const arc = Math.sin(t * Math.PI)
      const tx = x + dx * t + arc * 8
      const ty = y + dy * t - arc * arcHeight
      el.style.transform = "translate3d(" + tx + "px," + ty + "px,0) rotate(" + arc * -9 + "deg)"
      el.style.color = t > .72 && berth > .52 ? "white" : t > .15 ? "var(--rw-ink)" : "var(--foreground)"
    }
  }

  return {
    field, thread, bead, measure, paint,
    height: () => lift,
    pace: () => reduced.matches ? 0 : .6 + .4 * (parseFloat(getComputedStyle(root).getPropertyValue("--kf-speed")) || 1),
    tick(left: number) {
      thread.style.setProperty("--rw-time", String(reduced.matches ? Math.ceil(left * seconds) / seconds : left))
    },
    moveBead(ratio: number) {
      thread.style.setProperty("--rw-drawn", String(1 - ratio))
      bead.style.transform = "translateX(" + (ratio - 1) * thread.clientWidth + "px)"
    },
    reset(sent: boolean) {
      letters = []
      lift = Number(sent)
      bead.removeAttribute("data-pulling")
      thread.style.removeProperty("--rw-drawn")
      layer.replaceChildren()
      root.style.setProperty("--rw-lift", sent ? bubble.offsetHeight + 16 + "px" : "0px")
      for (const el of [editor, fill, target, source, layer, bead, grace]) el.removeAttribute("style")
    },
  }
}

function display(s: State) {
  return {
    draft: s.draft,
    message: s.phase === "editing" && s.last ? s.last : s.draft,
    remaining: s.remaining,
    status: s.phase === "queued" ? "Message queued. Undo available." : s.last ? "Sent" : "",
  }
}

export const rewindSend = definePrimitive({
  name: "rewind-send",
  state: (): State => ({
    draft: "I’ll bring the good coffee.",
    last: "", phase: "editing", remaining: undoSeconds,
  }),
  controlled: ["draft", "last", "phase", "remaining"],
  api: ({ store, onDestroy }) => {
    let root: HTMLElement
    let wave: ReturnType<typeof messageWave>
    let windowSeconds = undoSeconds
    let progress = 0
    let frame = 0
    let stopFlight: (() => void) | undefined
    let clock = 0
    let deadline = 0
    let stop: (() => void) | undefined
    let selection = [0, 0]
    let pausedAt = 0

    function pauseFlight() {
      cancelAnimationFrame(frame)
      stopFlight?.()
      stopFlight = undefined
    }

    function dispose() {
      stop?.()
      pauseFlight()
      cancelAnimationFrame(clock)
      clearTimeout(deadline)
    }
    onDestroy(dispose)

    function finish() {
      if (store.get().phase !== "queued" || pausedAt) return
      dispose()
      const text = store.get().draft
      const focused = root.matches(":focus-within")
      store.set({ phase: "editing", last: text, draft: "" })
      wave.reset(true)
      if (focused) frame = requestAnimationFrame(() => wave.field.focus({ preventScroll: true }))
      root.dispatchEvent(new CustomEvent<SendDetail>(sendEvent, { bubbles: true, detail: { text } }))
    }

    function count(end: number) {
      clearTimeout(deadline)
      cancelAnimationFrame(clock)
      deadline = window.setTimeout(finish, Math.max(0, end - performance.now()))
      function tick() {
        const left = Math.max(0, end - performance.now())
        const seconds = Math.ceil(left / 1000)
        if (seconds !== store.get().remaining) store.set({ remaining: seconds })
        wave.tick(left / (windowSeconds * 1000))
        if (left) clock = requestAnimationFrame(tick)
      }
      tick()
    }

    function travel(to: number) {
      pauseFlight()
      const from = progress
      const height = wave.height()
      const distance = Math.max(Math.abs(to - from), .42 * Math.abs(to - height))
      const length = (to ? 660 : 540) * Math.sqrt(distance)
      function paint(elapsed: number) {
        progress = from + (to - from) * elapsed
        wave.paint(progress, !!store.get().last, height + (to - height) * smooth(unit(elapsed * (to ? 1.8 : 1))))
      }
      function complete() {
        if (to !== 0) return
        store.set({ phase: "editing" })
        wave.reset(!!store.get().last)
        frame = requestAnimationFrame(() => {
          wave.field.focus({ preventScroll: true })
          wave.field.setSelectionRange(selection[0], selection[1])
        })
      }
      // The glyphs already carry individual easing and delay. Use one clock for the whole wave.
      if (motion) {
        paint(0)
        stopFlight = motion(root, length, paint, { ease: "linear", complete })
        return
      }
      const start = performance.now()
      const duration = length * wave.pace()
      function step() {
        const elapsed = duration ? unit((performance.now() - start) / duration) : 1
        paint(elapsed)
        if (elapsed < 1) frame = requestAnimationFrame(step)
        else complete()
      }
      step()
    }

    let end = 0
    function send() {
      const { phase, draft } = store.get()
      if (phase !== "editing" || !draft.trim()) return
      const focused = root.matches(":focus-within")
      selection = [wave.field.selectionStart, wave.field.selectionEnd]
      progress = 0
      pausedAt = 0
      end = performance.now() + windowSeconds * 1000
      store.set({ phase: "queued", remaining: windowSeconds })
      count(end)
      pauseFlight()
      frame = requestAnimationFrame(() => {
        wave.measure()
        if (focused) root.querySelector<HTMLElement>(".rw-undo")?.focus({ preventScroll: true })
        travel(1)
      })
    }
    function undo() {
      if (store.get().phase !== "queued") return
      dispose()
      pausedAt = 0
      store.set({ phase: "rewinding" })
      travel(0)
    }

    return {
      send, undo,
      edit(draft: string) {
        if (store.get().phase === "editing") store.set({ draft })
      },
      mount(el: HTMLElement) {
        root = el
        const seconds = Number(root.closest("[data-kf-rewind-undo]")?.getAttribute("data-kf-rewind-undo"))
        windowSeconds = Number.isInteger(seconds) && seconds >= 3 && seconds <= 30 ? seconds : undoSeconds
        const draft = root.closest("[data-kf-rewind-draft]")?.getAttribute("data-kf-rewind-draft")
        wave = messageWave(root, windowSeconds)
        if (draft != null || windowSeconds !== undoSeconds) {
          store.set({ draft: draft?.slice(0, draftLimit) ?? store.get().draft, remaining: windowSeconds })
        }
        const observer = new ResizeObserver(() => {
          if (store.get().phase === "editing") wave.reset(!!store.get().last)
          else {
            wave.measure()
            wave.paint(progress, !!store.get().last)
          }
        })
        observer.observe(root.querySelector(".rw-mirror")!)
        observer.observe(root.querySelector(".rw-copy")!)
        return () => { observer.disconnect(); dispose() }
      },
      rewind(event: PointerEvent, el: HTMLElement) {
        if (!event.isPrimary || event.button !== 0 || store.get().phase !== "queued") return
        stop?.()
        let pulled = 0
        const initial = progress
        pausedAt = performance.now()
        pauseFlight()
        cancelAnimationFrame(clock)
        clearTimeout(deadline)
        const track = wave.thread.getBoundingClientRect()
        const handle = wave.bead.getBoundingClientRect()
        const anchor = unit((handle.left + handle.width / 2 - track.left) / track.width)
        wave.bead.setAttribute("data-pulling", "")
        wave.moveBead(anchor)
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x }) => {
            const delta = (event.clientX - x) / track.width
            pulled = unit(1 - anchor + delta)
            progress = unit(initial - delta)
            wave.paint(progress, !!store.get().last)
            wave.moveBead(1 - pulled)
          },
          onEnd: (_event, canceled) => {
            wave.bead.removeAttribute("data-pulling")
            if (!pausedAt) return
            end += performance.now() - pausedAt
            pausedAt = 0
            if (!canceled && pulled >= .46) undo()
            else {
              wave.moveBead(1)
              count(end)
              travel(1)
            }
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof display>>({
      state: display,
      attrs: (s) => ({
        "data-phase": s.phase,
        "data-sent": s.last ? "" : undefined,
        "data-kf-engine": motion ? "motion" : undefined,
      }),
      bind: (el, { api }) => api.mount(el),
      on: { keydown: (e, { api }) => { if (e.key === "Escape") api.undo() } },
    }),
    field: slot({
      attrs: (s) => ({
        rows: "1", maxlength: String(draftLimit), placeholder: "Message", "aria-label": "Message",
        disabled: s.phase !== "editing" ? "" : undefined,
      }),
      bind: (el, { store }) => {
        const field = el as HTMLTextAreaElement
        const sync = () => { if (field.value !== store.get().draft) field.value = store.get().draft }
        sync()
        return store.subscribe(sync)
      },
      on: {
        input: (_, { el, api }) => api.edit((el as HTMLTextAreaElement).value),
        keydown: (e, { api, el }) => {
          if (e.key !== "Enter" || e.shiftKey || e.isComposing || el?.closest('[data-kf-rewind-enter="false"]')) return
          e.preventDefault()
          api.send()
        },
      },
    }),
    send: slot({
      attrs: (s) => ({
        type: "button", "aria-label": "Send message",
        disabled: !s.draft.trim() || s.phase !== "editing" ? "" : undefined,
      }),
      press: ({ api }) => api.send(),
    }),
    track: slot({ on: { pointerdown: (e, { el, api }) => el && api.rewind(e, el) } }),
    bead: slot({
      attrs: (s) => ({
        type: "button", "aria-label": "Drag left to rewind message",
        disabled: s.phase !== "queued" ? "" : undefined,
      }),
      press: ({ api }) => api.undo(),
    }),
    undo: slot({
      attrs: (s) => ({ type: "button", disabled: s.phase !== "queued" ? "" : undefined }),
      press: ({ api }) => api.undo(),
    }),
  }),
  agent: { actions: ["send", "undo", "edit"] },
})
