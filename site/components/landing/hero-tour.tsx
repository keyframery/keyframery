"use client"

/*
 * The hero's stage: twelve of the library's best pieces on one board, and a camera that travels between them.
 * The piece in focus is the real component, not a recording. A cursor works through a short task on it (an
 * agent books a viewing, a bag gets packed, a message is sent and taken back), and the moment a visitor moves
 * their own pointer over it the cursor steps aside and the component is theirs.
 *
 * How it stays smooth:
 * - The camera is one transform on the track. Tiles never move by themselves; a tile that has to come round
 *   the back of the board is re-homed while it is off screen on both sides.
 * - Every tile always shows a picture of its component at rest. The live component is mounted over that
 *   picture in the same state, so swapping one for the other cannot be seen. The next stop is mounted a
 *   moment early, so nothing loads while the camera is moving.
 * - The cursor is moved directly (no React state per frame) and stays on a handle while it is being dragged.
 *
 * Phones and touch screens get a short clip of each interaction and block in place of the live component. Under reduced
 * motion nothing travels or plays by itself: the first piece is simply there to use, and the controls work.
 */

import { ArrowLeft, ArrowRight, ArrowUpRight, CheckIcon, CopyIcon, Pause, Play } from "lucide-react"
import dynamic from "next/dynamic"
import Link from "next/link"
import * as React from "react"

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { interactionTarget } from "@site/lib/interaction-code"
import { interactions, interactionPath } from "@site/lib/interactions"
import { SITE } from "@site/lib/shared"
import { trackCopy } from "@site/lib/track-copy"
import { uiFrameworks } from "@site/lib/ui-frameworks"

const live: Record<string, React.ComponentType> = {
  waitlist: dynamic(() => import("@/blocks/waitlist"), { ssr: false }),
  "agent-pointer": dynamic(() => import("@/demos/agent-pointer"), { ssr: false }),
  approval: dynamic(() => import("@/demos/approval"), { ssr: false }),
  "orbit-copy": dynamic(() => import("@/interactions/orbit-copy"), { ssr: false }),
  "ribbon-gallery": dynamic(() => import("@/interactions/ribbon-gallery"), { ssr: false }),
  "rewind-send": dynamic(() => import("@/interactions/rewind-send"), { ssr: false }),
  "daylight-dial": dynamic(() => import("@/interactions/daylight-dial"), { ssr: false }),
  "prism-picker": dynamic(() => import("@/interactions/prism-picker"), { ssr: false }),
  "gravity-bag": dynamic(() => import("@/interactions/gravity-bag"), { ssr: false }),
  "elastic-feedback": dynamic(() => import("@/interactions/elastic-feedback"), { ssr: false }),
  "shortcut-stage": dynamic(() => import("@/interactions/shortcut-stage"), { ssr: false }),
  "signal-square": dynamic(() => import("@/interactions/signal-square"), { ssr: false }),
}

/* One thing the cursor does. `at` is the element it acts on; `say` is the label it carries. */
type Step = { at: string; nth?: number; say: string; wait?: number } & (
  /* `leave`: the cursor steps away after the click, because something else takes the stage. */
  | { click: true; leave?: boolean }
  | { type: string; enter?: boolean }
  /* `hold` is the handle the cursor stays on while the keys move it; `hop` are elements it visits, one per key. */
  | { keys: string; times: number; hold?: string; hop?: string }
  /* Take hold of the element, pull it this far (in the tile's own 800 by 500), and let go. */
  | { pull: readonly [number, number] }
)

type Stop = { id: string; kind: "component" | "interaction" | "block"; title?: string; task: string; steps: Step[] }

/* The tour, in the order the camera visits. */
const STOPS: Stop[] = [
  {
    id: "waitlist",
    kind: "block",
    title: "Waitlist ticket",
    task: "Join a waitlist by tearing off the stub",
    steps: [
      { at: ".wl-email", type: "ada@lovelace.dev", say: "Type an email", wait: 500 },
      { at: ".wl-stub .wl-top", pull: [96, 150], say: "Tear the stub off", wait: 3300 },
    ],
  },
  {
    id: "orbit-copy",
    kind: "interaction",
    task: "Choose how a link gets copied",
    steps: [
      { at: ".oc-toggle", click: true, say: "Show the formats", wait: 2300 },
      { at: ".oc-toggle", click: true, say: "Tuck them away", wait: 1200 },
    ],
  },
  {
    id: "daylight-dial",
    kind: "interaction",
    task: "Find an hour that works in two cities",
    steps: [
      { at: ".dd-dial", hold: ".dd-thumb", keys: "ArrowRight", times: 14, say: "Scrub to the afternoon", wait: 900 },
      { at: ".dd-second .dd-zone", click: true, say: "Change the second city", wait: 1100 },
      { at: ".dd-choice", nth: 4, click: true, say: "Pick it", wait: 1600 },
    ],
  },
  {
    id: "agent-pointer",
    kind: "component",
    title: "Agent Pointer",
    task: "An AI agent fills in the form while you watch",
    steps: [{ at: '[data-pointer-play="start"]', click: true, leave: true, say: "Let the agent do it", wait: 6400 }],
  },
  {
    id: "gravity-bag",
    kind: "interaction",
    task: "Pack two iced teas, then put one back",
    steps: [
      { at: ".gb-offer", nth: 0, click: true, say: "Add Melon", wait: 1100 },
      { at: ".gb-offer", nth: 2, click: true, say: "Add Berry", wait: 1300 },
      { at: ".gb-bag", click: true, say: "Tip the last one out", wait: 1600 },
    ],
  },
  {
    id: "approval",
    kind: "component",
    title: "Approval",
    task: "An agent asks before it refunds an order",
    steps: [
      { at: '[data-slot="approval"] [data-action="approve"]', click: true, say: "Approve the refund", wait: 3000 },
      { at: '[data-action="ask"]', click: true, say: "Ask again", wait: 1500 },
      { at: '[data-slot="approval"] [data-action="deny"]', click: true, say: "Say no this time", wait: 2400 },
    ],
  },
  {
    id: "signal-square",
    kind: "interaction",
    task: "Turn a link into a QR code",
    steps: [{ at: ".sq-field", type: "https://ui-sdk.dev/", enter: true, say: "Type a link", wait: 2400 }],
  },
  {
    id: "rewind-send",
    kind: "interaction",
    task: "Send a message, then take it back",
    steps: [
      { at: ".rw-field", type: "Six works. Save me a seat", say: "Write a reply", wait: 500 },
      { at: ".rw-send", click: true, say: "Send it", wait: 1500 },
      { at: ".rw-undo", click: true, say: "Undo before it leaves", wait: 1800 },
    ],
  },
  {
    id: "prism-picker",
    kind: "interaction",
    task: "Sample two colours and check contrast",
    steps: [
      { at: ".pr-loupe", nth: 0, hold: "self", keys: "ArrowRight", times: 12, say: "Move the text sample", wait: 800 },
      { at: ".pr-loupe", nth: 1, hold: "self", keys: "ArrowDown", times: 10, say: "Move the fill sample", wait: 900 },
      { at: ".pr-swap", click: true, say: "Swap them", wait: 1600 },
    ],
  },
  {
    id: "elastic-feedback",
    kind: "interaction",
    task: "Leave a rating and send it",
    steps: [
      { at: ".ef-rating", nth: 4, click: true, say: "Rate it", wait: 1200 },
      { at: ".ef-rating", nth: 1, click: true, say: "Change your mind", wait: 1200 },
      { at: ".ef-action", click: true, say: "Send feedback", wait: 1900 },
    ],
  },
  {
    id: "ribbon-gallery",
    kind: "interaction",
    task: "Pin one photo and keep browsing",
    steps: [
      { at: ".rg-controls button", nth: 2, click: true, say: "Next photo", wait: 1000 },
      { at: ".rg-compare", click: true, say: "Pin this one", wait: 1100 },
      { at: ".rg-controls button", nth: 2, click: true, say: "Keep browsing", wait: 1100 },
      { at: ".rg-controls button", nth: 2, click: true, say: "And again", wait: 1500 },
    ],
  },
  {
    id: "shortcut-stage",
    kind: "interaction",
    task: "Open search from a shortcut",
    steps: [
      { at: ".ss-slash", click: true, say: "Press the shortcut", wait: 1100 },
      { at: ".ss-input", type: "tabs", say: "Search the docs", wait: 1700 },
      { at: ".ss-shift", click: true, say: "Escape", wait: 1200 },
    ],
  },
]

const COLS = 4
const ROWS = STOPS.length / COLS
const N = STOPS.length
const mod = (value: number, n: number) => ((value % n) + n) % n

/* Where each stop sits on the board, as [column, row]. The board wraps round, and the route was picked so
   every move is to a neighbour but never in the same direction twice running: right, down, back up to the
   left, off a corner. The camera seems to wander, and a tile can arrive from any side. */
const ROUTE = [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [1, 2], [0, 1], [0, 2], [3, 0], [3, 2], [2, 0], [3, 1]] as const
const cell = (k: number) => ({ c: ROUTE[k][0], r: ROUTE[k][1] })
const titleOf = (stop: Stop) => stop.title ?? interactions.find((item) => item.slug === stop.id)!.title
const docsOf = (stop: Stop) => (stop.kind === "interaction" ? interactionPath(stop.id) : `/docs/${stop.kind}s/${stop.id}`)

/* The install command for a stop, in the framework picked. */
function commandOf(stop: Stop, framework: string) {
  if (stop.kind !== "component") return interactionTarget(SITE, stop.id, framework, stop.kind === "block" ? "blocks" : "interactions").command
  if (framework === "React") return `npx shadcn@latest add @keyframery/${stop.id}`
  const cli = framework === "Vue" ? "shadcn-vue" : framework === "Svelte" ? "shadcn-svelte" : "shadcn"
  return `npx ${cli}@latest add ${SITE}/r/${framework.toLowerCase()}/${stop.id}.json`
}

/* ---- The camera ----
   The board wraps round like a globe, so the camera's place and every tile's home are counted without
   wrapping: moving right from the last column goes on to column four, and the first column's tiles are
   re-homed there. A home only changes while that tile is out of sight. */
type Point = { x: number; y: number }
type View = { at: number; cam: Point; homes: Point[]; glide: boolean }

const nearest = (value: number, cam: number, n: number) => value + n * Math.round((cam - value) / n)
const settle = (home: number, cam: number, n: number) => (home - cam > n / 2 ? home - n : home - cam < -n / 2 ? home + n : home)
const shortest = (delta: number, n: number) => {
  const d = mod(delta, n)
  return d > n / 2 ? d - n : d
}
const homesAround = (cam: Point): Point[] => STOPS.map((_, k) => ({ x: nearest(cell(k).c, cam.x, COLS), y: nearest(cell(k).r, cam.y, ROWS) }))
const FIRST: View = { at: 0, cam: { x: 0, y: 0 }, homes: homesAround({ x: 0, y: 0 }), glide: true }

function travel(view: View, to: number): View {
  const { c, r } = cell(to)
  const dx = shortest(c - view.cam.x, COLS)
  const dy = shortest(r - view.cam.y, ROWS)
  const cam = { x: view.cam.x + dx, y: view.cam.y + dy }
  /* A move to a neighbour glides. Anything further is a cut, because on a board this small a far tile
     would have to be on both sides of the screen at once. */
  const glide = Math.abs(dx) <= 1 && Math.abs(dy) <= 1
  const homes = glide ? view.homes.map((home) => ({ x: settle(home.x, cam.x, COLS), y: settle(home.y, cam.y, ROWS) })) : homesAround(cam)
  return { at: to, cam, homes, glide }
}

const subscribe = (query: string) => (notify: () => void) => {
  const q = matchMedia(query)
  q.addEventListener("change", notify)
  return () => q.removeEventListener("change", notify)
}
const useMedia = (query: string, server = false) =>
  React.useSyncExternalStore(React.useMemo(() => subscribe(query), [query]), () => matchMedia(query).matches, () => server)

function setNative(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value)
  el.dispatchEvent(new Event("input", { bubbles: true }))
}

/* The live component, mounted over the tile's picture. It shows once it has drawn. */
function LiveSlot({ id, agentRun }: { id: string; agentRun: boolean }) {
  const node = React.useRef<HTMLDivElement>(null)
  const [ready, setReady] = React.useState(false)
  const Live = live[id]
  React.useEffect(() => {
    let timer = 0
    let tries = 0
    const look = () => {
      if (node.current?.firstElementChild) {
        timer = window.setTimeout(() => setReady(true), 160)
        return
      }
      if (tries++ < 250) timer = window.setTimeout(look, 40)
    }
    look()
    return () => window.clearTimeout(timer)
  }, [])
  /* `data-playback` tells the Agent Pointer demo to keep its run inside the tile (no modal dialog). */
  return (
    <div ref={node} data-live="" data-ready={ready ? "" : undefined} data-playback={agentRun ? "playing" : undefined} className="lp-tile-live">
      <Live />
    </div>
  )
}

const frameworks = uiFrameworks.filter((item) => item.supported)

export function HeroTour() {
  const stage = React.useRef<HTMLDivElement>(null)
  const tiles = React.useRef<(HTMLDivElement | null)[]>([])
  const cursor = React.useRef<HTMLDivElement>(null)
  const say = React.useRef<HTMLSpanElement>(null)
  const reduced = useMedia("(prefers-reduced-motion: reduce)")
  const roomy = useMedia("(min-width: 1024px) and (pointer: fine)", true)

  const [view, setView] = React.useState(FIRST)
  const viewNow = React.useRef(FIRST)
  /* Which tiles have their live component mounted, and under which key (a new key is a fresh component). */
  const [mounted, setMounted] = React.useState<Record<number, number>>({ 0: 0 })
  const mountedNow = React.useRef<Record<number, number>>({ 0: 0 })
  const serial = React.useRef(0)
  const untouched = React.useRef(new Set<number>([0])) // mounted early and not yet played
  const [run, setRun] = React.useState(0)
  const [fade, setFade] = React.useState(false) // a cut: the board dips out, moves, and comes back
  const [mode, setMode] = React.useState<"tour" | "yours" | "paused">("tour")
  const [inView, setInView] = React.useState(false)
  const [done, setDone] = React.useState(0) // steps finished at this stop
  const [framework, setFramework] = React.useState("React")
  const [copied, setCopied] = React.useState(false)

  const stop = STOPS[view.at]
  const command = commandOf(stop, framework)
  const playing = mode === "tour" && inView && !reduced

  const mount = (next: Record<number, number>) => {
    mountedNow.current = next
    setMounted(next)
  }

  /* Put the camera on a stop. */
  const show = React.useCallback((next: View) => {
    const from = viewNow.current.at
    const before = mountedNow.current
    const keep = untouched.current.has(next.at) && before[next.at] !== undefined
    const after: Record<number, number> = { [next.at]: keep ? before[next.at] : ++serial.current }
    /* The tile the camera leaves keeps its component while it slides away, so nothing changes on screen. */
    if (next.glide && from !== next.at && before[from] !== undefined) after[from] = before[from]
    untouched.current = new Set()
    viewNow.current = next
    setView(next)
    mount(after)
    setDone(0)
    setCopied(false)
    setRun((n) => n + 1)
  }, [])

  const cutting = React.useRef(0)
  const go = React.useCallback((to: number) => {
    const target = mod(to, N)
    if (target === viewNow.current.at) return
    const next = travel(viewNow.current, target)
    window.clearTimeout(cutting.current)
    if (next.glide || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFade(false)
      show(next)
      return
    }
    setFade(true)
    cutting.current = window.setTimeout(() => {
      show(next)
      cutting.current = window.setTimeout(() => setFade(false), 60)
    }, 190)
  }, [show])
  const step = React.useCallback((by: number) => go(viewNow.current.at + by), [go])
  React.useEffect(() => () => window.clearTimeout(cutting.current), [])

  React.useEffect(() => {
    const el = stage.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && !document.hidden), { threshold: 0.3 })
    io.observe(el)
    const visibility = () => {
      if (document.hidden) setInView(false)
      else {
        const box = el.getBoundingClientRect()
        setInView(box.bottom > innerHeight * 0.3 && box.top < innerHeight * 0.7)
      }
    }
    document.addEventListener("visibilitychange", visibility)
    return () => {
      io.disconnect()
      document.removeEventListener("visibilitychange", visibility)
    }
  }, [])

  /* The tour: wait for the camera, work through the task, hold on the result, move on. */
  const played = React.useRef(false)
  React.useEffect(() => {
    if (!playing) return
    let alive = true
    let frame = 0
    const timers: number[] = []
    const sleep = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)))
    const at = view.at
    const tile = tiles.current[at]
    const board = stage.current
    const arrow = cursor.current
    if (!tile || !board || !arrow) return

    const centre = (el: Element) => {
      const box = board.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }
    }
    let here = { x: 0, y: 0 }
    const place = (to: { x: number; y: number }, ms: number) => {
      arrow.style.transitionDuration = `${ms}ms`
      arrow.style.transform = `translate3d(${to.x.toFixed(1)}px, ${to.y.toFixed(1)}px, 0)`
      here = to
    }
    /* Travel time follows the distance, so short hops are quick and long ones never rush. */
    const moveTo = async (el: Element, label?: string) => {
      const to = centre(el)
      const ms = Math.round(Math.min(820, Math.max(380, 240 + Math.hypot(to.x - here.x, to.y - here.y) * 1.15)))
      if (label !== undefined && say.current) say.current.textContent = label
      place(to, ms)
      arrow.dataset.on = ""
      await sleep(ms + 90)
    }
    const press = async () => {
      arrow.dataset.down = ""
      await sleep(130)
      delete arrow.dataset.down
    }
    /* Stay on a handle while it moves, frame by frame. */
    const hold = (el: Element) => {
      const follow = () => {
        place(centre(el), 0)
        frame = requestAnimationFrame(follow)
      }
      frame = requestAnimationFrame(follow)
      return () => cancelAnimationFrame(frame)
    }

    const runTour = async () => {
      await sleep(run <= 1 && at === 0 ? 900 : viewNow.current.glide ? 1180 : 520)
      if (!alive) return
      if (!roomy) {
        await sleep(4600)
        if (alive) step(1)
        return
      }
      /* Coming back to a stop that has already been played: start it afresh. */
      if (played.current) {
        played.current = false
        mount({ ...mountedNow.current, [at]: ++serial.current })
        await sleep(120)
      }
      for (let i = 0; i < 150 && alive && !tile.querySelector("[data-live][data-ready]"); i++) await sleep(40)
      const root = tile.querySelector<HTMLElement>("[data-live][data-ready]")
      if (!alive) return
      if (!root) {
        await sleep(2600)
        if (alive) step(1)
        return
      }
      await sleep(320)
      if (!alive) return
      /* The cursor comes in from the tile's lower right corner. */
      const body = tile.getBoundingClientRect()
      const box = board.getBoundingClientRect()
      place({ x: body.left - box.left + body.width * 0.78, y: body.top - box.top + body.height * 0.86 }, 0)
      played.current = true

      for (const [index, move] of STOPS[at].steps.entries()) {
        if (!alive) return
        const el = root.querySelectorAll<HTMLElement>(move.at)[move.nth ?? 0]
        if (!el) continue
        const handle = "keys" in move && move.hold ? (move.hold === "self" ? el : root.querySelector<HTMLElement>(move.hold)) : null
        const hops = "keys" in move && move.hop ? root.querySelectorAll<HTMLElement>(move.hop) : null
        await moveTo(handle ?? hops?.[0] ?? el, move.say)
        if (!alive) return
        if ("click" in move) {
          await press()
          el.click()
          if (move.leave) delete arrow.dataset.on
        } else if ("type" in move) {
          await press()
          const field = el as HTMLInputElement
          setNative(field, "")
          for (let i = 1; i <= move.type.length && alive; i++) {
            setNative(field, move.type.slice(0, i))
            await sleep(34 + ((i * 37) % 5) * 9)
          }
          if (move.enter) {
            await sleep(260)
            field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
          }
        } else if ("pull" in move) {
          const from = centre(el)
          const unit = tile.clientWidth / 800
          const send = (type: string) => {
            const box = board.getBoundingClientRect()
            el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: "mouse", isPrimary: true, clientX: box.left + here.x, clientY: box.top + here.y }))
          }
          arrow.dataset.down = ""
          send("pointerdown")
          await sleep(220)
          /* The paper resists, then gives: start slowly and end quickly. */
          const began = performance.now()
          await new Promise<void>((resolve) => {
            const drag = (now: number) => {
              const p = Math.min(1, Math.max(0, (now - began) / 900))
              const far = p * p * (2.2 - 1.2 * p)
              place({ x: from.x + move.pull[0] * unit * far, y: from.y + move.pull[1] * unit * far }, 0)
              send("pointermove")
              if (p < 1 && alive) frame = requestAnimationFrame(drag)
              else resolve()
            }
            frame = requestAnimationFrame(drag)
          })
          await sleep(260)
          send("pointerup")
          delete arrow.dataset.down
          delete arrow.dataset.on
        } else {
          arrow.dataset.down = ""
          const release = handle ? hold(handle) : undefined
          for (let i = 0; i < move.times && alive; i++) {
            el.dispatchEvent(new KeyboardEvent("keydown", { key: move.keys, bubbles: true, cancelable: true }))
            if (hops?.[i]) place(centre(hops[i]), 150)
            /* Slow, fast, slow: a hand starting and ending a drag. */
            await sleep(Math.round(64 * (1.9 - 1.1 * Math.sin((Math.PI * (i + 0.5)) / move.times))))
          }
          await sleep(260)
          release?.()
          delete arrow.dataset.down
        }
        if (!alive) return
        setDone(index + 1)
        await sleep(move.wait ?? 1000)
      }
      if (!alive) return
      delete arrow.dataset.on
      await sleep(240)
      if (!alive) return
      /* Mount the next stop now, while nothing is moving, so its code has loaded and drawn before the
         camera sets off. */
      const next = mod(at + 1, N)
      if (mountedNow.current[next] === undefined) {
        untouched.current.add(next)
        mount({ ...mountedNow.current, [next]: ++serial.current })
      }
      await sleep(900)
      if (alive) step(1)
    }
    void runTour()
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      timers.forEach((t) => window.clearTimeout(t))
      delete arrow.dataset.on
      delete arrow.dataset.down
    }
  }, [playing, view.at, run, roomy, step])

  /* A visitor who moves their own pointer over the piece in focus takes it over. A pointer that is only
     resting there while the camera moves does not count. */
  const leave = React.useRef(0)
  const seen = React.useRef<{ x: number; y: number } | null>(null)
  const overTile = (event: React.PointerEvent) => {
    if (mode !== "tour" || !roomy || event.pointerType === "touch" || !event.isTrusted) return
    if (!seen.current) {
      seen.current = { x: event.clientX, y: event.clientY }
      return
    }
    if (Math.hypot(event.clientX - seen.current.x, event.clientY - seen.current.y) < 8) return
    window.clearTimeout(leave.current)
    setMode("yours")
  }
  const offTile = () => {
    seen.current = null
    window.clearTimeout(leave.current)
    if (mode !== "yours") return
    leave.current = window.setTimeout(() => {
      setMode("tour")
      step(1)
    }, 2400)
  }
  React.useEffect(() => () => window.clearTimeout(leave.current), [])

  const pick = (to: number) => {
    window.clearTimeout(leave.current)
    seen.current = null
    if (mode === "yours") setMode("tour")
    go(to)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      trackCopy("install_copy", "install-command")
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const steps = stop.steps.length
  return (
    <div ref={stage} className="lp-tour" data-mode={mode} data-fade={fade ? "" : undefined}>
      <div className="lp-tour-window">
        {/* The camera pulls back a little while it travels and comes in again as it arrives. Two names for the
            same animation, so each move starts it afresh. */}
        <div className="lp-tour-zoom" style={{ animationName: !view.glide || run === 0 ? "none" : run % 2 ? "lp-fly-a" : "lp-fly-b" }}>
        <div className="lp-tour-track" style={{ "--cx": view.cam.x, "--cy": view.cam.y } as React.CSSProperties}>
          {STOPS.map((item, k) => {
            const focused = k === view.at
            const home = view.homes[k]
            const near = Math.abs(home.x - view.cam.x) <= 1 && home.y === view.cam.y
            const key = mounted[k]
            return (
              <div
                key={item.id}
                ref={(el) => { tiles.current[k] = el }}
                className="lp-tile lp-daylight kf-day"
                data-focus={focused ? "" : undefined}
                data-kind={item.kind}
                style={{ "--hx": home.x, "--hy": home.y } as React.CSSProperties}
                onPointerMove={focused ? overTile : undefined}
                onPointerDown={focused && mode === "tour" && roomy ? (event) => { if (event.isTrusted) setMode("yours") } : undefined}
                onPointerLeave={focused ? offTile : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a fixed picture straight from /public */}
                <img src={`/landing/tour/${item.id}.webp`} alt="" width={1600} height={1000} className="lp-tile-still"
                  loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : undefined} decoding="async" />
                {roomy && key !== undefined && <LiveSlot key={key} id={item.id} agentRun={mode === "tour"} />}
                {!roomy && focused && !reduced && item.kind !== "component" && (
                  <video key={run} className="lp-tile-clip" src={item.kind === "block" ? `/landing/tour/${item.id}.mp4` : `/interactions/${item.id}.mp4`} muted playsInline autoPlay loop aria-hidden="true" />
                )}
                {!focused && (
                  <button type="button" className="lp-tile-pick" onClick={() => pick(k)} aria-label={`Show ${titleOf(item)}`} tabIndex={near ? 0 : -1} />
                )}
              </div>
            )
          })}
        </div>
        </div>
      </div>

      {/* The cursor travels in the stage's own space, above the board. */}
      <div ref={cursor} aria-hidden="true" className="lp-cursor">
        <span className="lp-cursor-ring" />
        <svg viewBox="0 0 24 24" width="24" height="24" className="lp-cursor-arrow">
          <path d="M5.2 2.6 19.6 12l-6.5 1.2-3 6Z" fill="#0b0b0c" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span ref={say} className="lp-cursor-say" />
      </div>

      {/* The reel: what is on, where the tour is, and the command that installs it. */}
      <div className="lp-reel">
        <div className="lp-reel-now">
          <p className="min-w-0 truncate">
            <span className="lp-reel-title">{titleOf(stop)}</span>
            <span className="lp-reel-task">{mode === "yours" ? "Yours to try. The tour picks up when you leave." : stop.task}</span>
          </p>
          <Link prefetch={false} href={docsOf(stop)} className="lp-reel-docs">
            Docs <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        </div>

        <div className="lp-reel-line">
          <div className="flex shrink-0 items-center">
            <button type="button" onClick={() => pick(view.at - 1)} className="lp-reel-key" aria-label="Previous">
              <ArrowLeft aria-hidden className="size-3.5" />
            </button>
            {!reduced && (
              <button type="button" className="lp-reel-key" aria-label={mode === "paused" ? "Play the tour" : "Pause the tour"}
                onClick={() => {
                  if (mode === "paused") {
                    setMode("tour")
                    step(1)
                  } else setMode("paused")
                }}>
                {mode === "paused" ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
              </button>
            )}
            <button type="button" onClick={() => pick(view.at + 1)} className="lp-reel-key" aria-label="Next">
              <ArrowRight aria-hidden className="size-3.5" />
            </button>
          </div>
          <ol className="lp-reel-frames" style={{ "--p": steps ? done / steps : 0 } as React.CSSProperties}>
            {STOPS.map((item, k) => (
              <li key={item.id} data-state={k < view.at ? "past" : k === view.at ? "now" : undefined}>
                <button type="button" onClick={() => pick(k)} aria-label={`Show ${titleOf(item)}`} aria-current={k === view.at ? "step" : undefined} title={titleOf(item)}>
                  <i aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="lp-reel-gap"><b /></span>
              </li>
            ))}
          </ol>
          <span className="lp-reel-count">
            {String(view.at + 1).padStart(2, "0")}<span> / {N}</span>
          </span>
        </div>

        <div className="lp-reel-install">
          <SegmentedControl aria-label="Framework" value={framework} onValueChange={(next) => next && setFramework(next as string)} className="lp-reel-frameworks">
            {frameworks.map((item) => (
              <SegmentedControlItem key={item.name} value={item.name} aria-label={item.name} title={item.name}>
                <svg viewBox={item.viewBox} aria-hidden="true" className="size-3.5 fill-current">
                  {item.paths.map((d) => <path key={d.slice(0, 24)} d={d} />)}
                </svg>
                <span className="sr-only">{item.name}</span>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          {/* Shown with the long registry address folded, so the part that changes stays in view. Copy takes it whole. */}
          <code className="lp-reel-command" title={command}>{command.replace("https://", "").replace("/r/interactions/install/", "/…/")}</code>
          <button type="button" onClick={copy} className="lp-reel-copy" aria-label={`Copy the install command for ${titleOf(stop)}`}>
            {copied ? <CheckIcon aria-hidden className="size-3.5" /> : <CopyIcon aria-hidden className="size-3.5" />}
            <span className="grid">
              <span className={copied ? "invisible col-start-1 row-start-1" : "col-start-1 row-start-1"}>Copy</span>
              <span className={copied ? "col-start-1 row-start-1" : "invisible col-start-1 row-start-1"}>Copied</span>
            </span>
          </button>
          <span role="status" className="sr-only">{copied ? `Copied the install command for ${titleOf(stop)}` : ""}</span>
        </div>
      </div>
    </div>
  )
}
