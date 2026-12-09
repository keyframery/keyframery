"use client"

import * as React from "react"

import { INSTRUMENTS, TUNINGS, type Instrument, type PlayedNote } from "@/components/core/guitar"
import { noteName } from "@/components/core/guitar-theory"
import { Guitar, GuitarStatus, useGuitar, useGuitarState } from "@/components/primitives/guitar"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

export * from "@/components/primitives/guitar"

/* ---------- Geometry: a real scale, frets placed by the rule of 18 (12th root of 2) ---------- */

const W = 1640
const H = 460
const CROP = 66
const CY = 230
const NUT = 212
const SADDLE = 1530
const SCALE = SADDLE - NUT
const FRETS = 20
const fretX = (n: number) => NUT + SCALE * (1 - 2 ** (-n / 12))
const BOARD_END = fretX(FRETS) + 12
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const boardHalf = (x: number) => lerp(55, 66, (x - NUT) / (BOARD_END - NUT))
const stringHalf = (x: number) => lerp(44, 60, (x - NUT) / SCALE)
/** y of a string (1 = high E, on top like tab) at x. */
const stringY = (s: number, x: number) => CY - stringHalf(x) + ((s - 1) / 5) * 2 * stringHalf(x)
const between = (n: number) => (n <= 0 ? NUT + 14 : fretX(n) - (fretX(n) - fretX(n - 1)) * 0.46)
const GAUGE = [1.15, 1.45, 1.95, 2.45, 2.95, 3.5]

type Look = { top: string; grainA: string; grainB: string; wound: [string, string]; plain: string; woundFrom: number; electric: boolean; nylon: boolean }
const LOOKS: Record<Instrument, Look> = {
  "acoustic-steel": { top: "spruce", grainA: "", grainB: "", wound: ["#c8a067", "#7d5d33"], plain: "#dcdcd8", woundFrom: 3, electric: false, nylon: false },
  "acoustic-nylon": { top: "cedar", grainA: "", grainB: "", wound: ["#d8d8d4", "#8a8a86"], plain: "#efe6d6", woundFrom: 4, electric: false, nylon: true },
  "electric-clean": { top: "burst", grainA: "", grainB: "", wound: ["#d2d2ce", "#7f7f7b"], plain: "#dededa", woundFrom: 4, electric: true, nylon: false },
  "electric-jazz": { top: "burst", grainA: "", grainB: "", wound: ["#d2d2ce", "#7f7f7b"], plain: "#dededa", woundFrom: 3, electric: true, nylon: false },
  "electric-crunch": { top: "burst", grainA: "", grainB: "", wound: ["#d2d2ce", "#7f7f7b"], plain: "#dededa", woundFrom: 4, electric: true, nylon: false },
  "electric-lead": { top: "black", grainA: "", grainB: "", wound: ["#d2d2ce", "#7f7f7b"], plain: "#dededa", woundFrom: 4, electric: true, nylon: false },
}

/* ---------- The instrument ---------- */

type Ring = { t0: number; amp: number; x1: number; tau: number }

export function GuitarInstrument({ className }: { className?: string }) {
  const api = useGuitar()
  const instrument = useGuitarState(s => s.instrument)
  const capo = useGuitarState(s => s.capo)
  const held = useGuitarState(s => s.held)
  const chord = useGuitarState(s => s.now.chord)
  const tuningNotes = useGuitarState(s => s.tuningNotes)
  const detune = useGuitarState(s => s.detune)
  const look = LOOKS[instrument]
  const lenses = React.useRef<(SVGPathElement | null)[]>([])
  const rings = React.useRef<(Ring | null)[]>([null, null, null, null, null, null])
  const pick = React.useRef<SVGGElement | null>(null)
  const frame = React.useRef(0)
  const pickRest = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const reduced = React.useRef(false)

  React.useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  }, [])

  const draw = React.useCallback(() => {
    const now = performance.now()
    let alive = false
    rings.current.forEach((ring, i) => {
      const path = lenses.current[i]
      if (!path) return
      if (!ring) { path.setAttribute("d", ""); return }
      const age = now - ring.t0
      const a = ring.amp * Math.exp(-age / ring.tau) * (reduced.current ? 0.4 : 0.86 + 0.14 * Math.sin(age * 0.09 + i))
      if (a < 0.06) { rings.current[i] = null; path.setAttribute("d", ""); return }
      alive = true
      const s = i + 1
      const x1 = ring.x1
      const x2 = SADDLE
      const xm = (x1 + x2) / 2
      const y1 = stringY(s, x1)
      const y2 = stringY(s, x2)
      const ym = (y1 + y2) / 2
      const h = a * (2.4 + (6 - s) * 0.5) * 2
      path.setAttribute("d", `M${x1},${y1} Q${xm},${ym - h} ${x2},${y2} Q${xm},${ym + h} ${x1},${y1}Z`)
    })
    frame.current = alive ? requestAnimationFrame(draw) : 0
  }, [])

  React.useEffect(() => api.onNote((note: PlayedNote) => {
    const index = note.string - 1
    const fretAt = note.fret
    const x1 = note.technique === "harmonic" ? NUT : fretAt > 0 ? fretX(fretAt) : NUT
    const tau = note.technique === "dead" ? 70 : note.technique === "palm-mute" ? 160 : note.technique === "let-ring" || note.technique === "harmonic" ? 1700 : 1100
    rings.current[index] = { t0: performance.now(), amp: Math.min(1.1, note.velocity + 0.2), x1, tau }
    if (!frame.current) frame.current = requestAnimationFrame(draw)
    const g = pick.current
    if (g) {
      g.style.transitionDuration = "38ms"
      g.style.transform = `translate(0px, ${stringY(note.string, 1330) - CY}px)`
      if (pickRest.current) clearTimeout(pickRest.current)
      pickRest.current = setTimeout(() => {
        g.style.transitionDuration = "420ms"
        g.style.transform = "translate(0px, 92px)"
      }, 520)
    }
  }), [api, capo, draw])

  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const capoX = capo > 0 ? fretX(capo) - (fretX(capo) - fretX(capo - 1)) * 0.32 : NUT - 60

  return (
    <svg viewBox={`0 ${CROP} ${W} ${H - CROP * 2}`} className={cn("block h-auto w-full select-none", className)} role="img" aria-label={`${INSTRUMENTS[instrument].label}, ${tuningNotes.map(noteName).join(" ")}${capo ? `, capo ${capo}` : ""}`}>
      <defs>
        <filter id="kf-g-rosewood" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.21" numOctaves="3" seed="7" />
          <feColorMatrix values="0.15 0 0 0 0.13  0.085 0 0 0 0.074  0.06 0 0 0 0.05  0 0 0 0 1" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="kf-g-ebony" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.16" numOctaves="2" seed="3" />
          <feColorMatrix values="0.07 0 0 0 0.07  0.05 0 0 0 0.05  0.04 0 0 0 0.04  0 0 0 0 1" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="kf-g-spruce" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0012 0.075" numOctaves="3" seed="11" />
          <feColorMatrix values="0.13 0 0 0 0.79  0.12 0 0 0 0.635  0.1 0 0 0 0.42  0 0 0 0 1" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="kf-g-cedar" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0012 0.07" numOctaves="3" seed="5" />
          <feColorMatrix values="0.14 0 0 0 0.62  0.1 0 0 0 0.37  0.07 0 0 0 0.2  0 0 0 0 1" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="kf-g-tortoise" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="2" />
          <feColorMatrix values="0 0 0 0.9 -0.25  0 0 0 0.45 -0.14  0 0 0 0.12 -0.03  0 0 0 0 0.96" />
          <feComponentTransfer><feFuncA type="linear" slope="0" intercept="0.94" /></feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="kf-g-soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.4" /></filter>
        <filter id="kf-g-shadow" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
        <radialGradient id="kf-g-light" cx="0.28" cy="0.2" r="0.95">
          <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
        <radialGradient id="kf-g-burst" cx="0.62" cy="0.5" r="0.7">
          <stop offset="0" stopColor="#f0b04a" />
          <stop offset="0.45" stopColor="#c8741f" />
          <stop offset="0.75" stopColor="#5a2209" />
          <stop offset="1" stopColor="#1a0a04" />
        </radialGradient>
        <radialGradient id="kf-g-black" cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#2b2b2e" />
          <stop offset="1" stopColor="#060607" />
        </radialGradient>
        <radialGradient id="kf-g-hole" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#060403" />
          <stop offset="0.8" stopColor="#120b06" />
          <stop offset="1" stopColor="#2a1a0e" />
        </radialGradient>
        <radialGradient id="kf-g-pearl" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#e9eef2" />
          <stop offset="0.75" stopColor="#d8cfe0" />
          <stop offset="1" stopColor="#c8dcd8" />
        </radialGradient>
        <linearGradient id="kf-g-fret" x1="0" x2="1">
          <stop offset="0" stopColor="#77777a" />
          <stop offset="0.45" stopColor="#f6f6f2" />
          <stop offset="0.6" stopColor="#d4d4d0" />
          <stop offset="1" stopColor="#6c6c6f" />
        </linearGradient>
        <linearGradient id="kf-g-bone" x1="0" x2="1">
          <stop offset="0" stopColor="#cfc2a4" />
          <stop offset="0.5" stopColor="#f3ecdc" />
          <stop offset="1" stopColor="#bfb090" />
        </linearGradient>
        <linearGradient id="kf-g-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfbfb" />
          <stop offset="0.45" stopColor="#a9abaf" />
          <stop offset="0.55" stopColor="#7b7e83" />
          <stop offset="1" stopColor="#e4e5e7" />
        </linearGradient>
        <linearGradient id="kf-g-board-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.4" />
          <stop offset="0.18" stopColor="#000" stopOpacity="0" />
          <stop offset="0.82" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        <pattern id="kf-g-wound" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(68)">
          <rect width="2.6" height="2.6" fill={look.wound[0]} />
          <rect width="0.9" height="2.6" fill={look.wound[1]} />
        </pattern>
        <clipPath id="kf-g-board-clip"><path d={boardPath()} /></clipPath>
        <clipPath id="kf-g-body-clip"><path d={bodyPath()} /></clipPath>
        <clipPath id="kf-g-head-clip"><path d={headPath()} /></clipPath>
      </defs>

      {/* Body */}
      <g clipPath="url(#kf-g-body-clip)">
        {look.top === "spruce" || look.top === "cedar"
          ? <rect x="900" y="0" width="760" height={H} filter={`url(#kf-g-${look.top})`} />
          : <rect x="900" y="0" width="760" height={H} fill={`url(#kf-g-${look.top})`} />}
        <rect x="900" y="0" width="760" height={H} fill="url(#kf-g-light)" />
        {!look.electric && <Rosette />}
        {!look.electric && !look.nylon && <path d="M1330,92 C1372,112 1418,96 1440,60 C1470,10 1460,-20 1440,-20 L1250,-20 C1262,30 1290,76 1330,92Z" filter="url(#kf-g-tortoise)" />}
        {look.electric && <Pickups instrument={instrument} />}
        <path d={bodyPath()} fill="none" stroke="#f1e6cf" strokeWidth="5" />
        <path d={bodyPath()} fill="none" stroke="#1a0f08" strokeWidth="2" transform="translate(5,0)" />
      </g>
      <Bridge electric={look.electric} nylon={look.nylon} />

      {/* Headstock */}
      <path d={headPath()} transform="translate(4,10)" fill="#000" opacity="0.45" filter="url(#kf-g-shadow)" />
      <g clipPath="url(#kf-g-head-clip)">
        <rect x="0" y="0" width={NUT} height={H} filter="url(#kf-g-ebony)" />
        <rect x="0" y="0" width={NUT} height={H} fill="url(#kf-g-light)" />
      </g>
      <path d={headPath()} fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="1.5" />
      <path d={`M${NUT - 34},${CY - 14} q-12,14 0,28 h22 v-28 z`} fill="#0b0b0c" stroke="#3a3a3a" strokeWidth="1" />
      <text x="86" y={CY + 5} fill="#c9c9c6" fillOpacity="0.55" fontSize="15" fontWeight="600" letterSpacing="1.5" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif">keyframery</text>
      {[1, 2, 3, 4, 5, 6].map(s => <Tuner key={s} string={s} cents={detune[6 - s]} note={tuningNotes[6 - s]} />)}

      {/* Neck shadow on the body, then the fretboard */}
      <path d={boardPath()} transform="translate(0,9)" fill="#000" opacity="0.5" filter="url(#kf-g-shadow)" />
      <g clipPath="url(#kf-g-board-clip)">
        <rect x={NUT} y="0" width={BOARD_END - NUT} height={H} filter={look.electric && instrument === "electric-lead" ? "url(#kf-g-ebony)" : "url(#kf-g-rosewood)"} />
        <rect x={NUT} y={CY - 70} width={BOARD_END - NUT} height="140" fill="url(#kf-g-board-shade)" />
        {[3, 5, 7, 9, 15, 17, 19].map(n => <circle key={n} cx={between(n)} cy={CY} r={n > 12 ? 6.5 : 7.5} fill="url(#kf-g-pearl)" />)}
        <circle cx={between(12)} cy={CY - 26} r="7.5" fill="url(#kf-g-pearl)" />
        <circle cx={between(12)} cy={CY + 26} r="7.5" fill="url(#kf-g-pearl)" />
        {Array.from({ length: FRETS }, (_, i) => i + 1).map(n => (
          <g key={n}>
            <rect x={fretX(n) + 2} y="0" width="4" height={H} fill="#000" opacity="0.35" />
            <rect x={fretX(n) - 2.4} y="0" width="4.8" height={H} fill="url(#kf-g-fret)" />
          </g>
        ))}
      </g>
      <path d={boardPath()} fill="none" stroke="#efe2c6" strokeOpacity="0.75" strokeWidth="1.6" />
      <rect x={NUT - 7} y={CY - boardHalf(NUT) - 1} width="12" height={boardHalf(NUT) * 2 + 2} rx="2" fill="url(#kf-g-bone)" />

      {/* Strings: shadow, headstock run, body run, the blur of a ringing string */}
      {[6, 5, 4, 3, 2, 1].map(s => {
        const wound = s >= look.woundFrom
        const color = wound ? "url(#kf-g-wound)" : look.plain
        const post = postOf(s)
        const width = GAUGE[s - 1] * (look.nylon ? 1.15 : 1)
        return (
          <g key={s}>
            <line x1={NUT} y1={stringY(s, NUT) + 5} x2={SADDLE} y2={stringY(s, SADDLE) + 7} stroke="#000" strokeOpacity="0.4" strokeWidth={width + 1} filter="url(#kf-g-soft)" />
            <line x1={post.x} y1={post.y} x2={NUT} y2={stringY(s, NUT)} stroke={color} strokeWidth={width} strokeLinecap="round" />
            <line x1={NUT} y1={stringY(s, NUT)} x2={SADDLE} y2={stringY(s, SADDLE)} stroke={color} strokeWidth={width} />
            <line x1={NUT} y1={stringY(s, NUT) - width * 0.3} x2={SADDLE} y2={stringY(s, SADDLE) - width * 0.3} stroke="#fff" strokeOpacity={wound ? 0.28 : 0.55} strokeWidth="0.5" />
            <path ref={el => { lenses.current[s - 1] = el }} fill={wound ? look.wound[0] : look.plain} fillOpacity="0.32" />
            <circle cx={post.x} cy={post.y} r="5.5" fill="url(#kf-g-chrome)" stroke="#333" strokeWidth="0.8" />
          </g>
        )
      })}

      {/* Capo */}
      <g style={{ transform: `translateX(${capoX}px)`, transition: "transform 420ms cubic-bezier(.2,.8,.2,1), opacity 200ms", opacity: capo > 0 ? 1 : 0 }}>
        <rect x="-9" y={CY - 92} width="18" height="184" rx="7" fill="#111" />
        <rect x="-6" y={CY - 86} width="12" height="172" rx="5" fill="#232325" />
        <rect x="-11" y={CY - 106} width="22" height="22" rx="5" fill="url(#kf-g-chrome)" />
        <rect x="-4" y={CY + 84} width="8" height="40" rx="3" fill="url(#kf-g-chrome)" />
      </g>

      {/* Fingers: where the hand holds each string now */}
      {held.map((fret, index) => {
        const s = 6 - index
        if (fret === null) return null
        const at = fret
        const x = at > 0 ? between(at) : NUT + 16
        const y = stringY(s, x)
        const midi = tuningNotes[index] + at
        return (
          <g key={index} style={{ transform: `translate(${x}px, ${y}px)`, transition: "transform 90ms ease-out" }}>
            <circle r={at > 0 ? 12.5 : 9} fill={at > 0 ? "#fff6e6" : "none"} stroke="#ffd79a" strokeWidth={at > 0 ? 0 : 2.5} opacity={at > 0 ? 0.95 : 0.9} />
            {at > 0 && <text y="3.6" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#3b2412" fontFamily="Inter, system-ui, sans-serif">{noteName(midi).replace(/-?\d+$/, "")}</text>}
          </g>
        )
      })}

      {/* Strings the chord leaves out */}
      {chord && held.map((fret, index) => fret === null && (
        <text key={index} x={NUT - 20} y={stringY(6 - index, NUT) + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffd79a" fillOpacity="0.85" fontFamily="Inter, system-ui, sans-serif">×</text>
      ))}

      {/* The pick */}
      <g ref={pick} style={{ transform: "translate(0px, 92px)", transition: "transform 420ms cubic-bezier(.2,.8,.2,1)" }}>
        <g transform={`translate(1330, ${CY}) rotate(-24)`}>
          <path d="M0,-16 C13,-16 17,-6 10,6 C6,12 2,17 0,19 C-2,17 -6,12 -10,6 C-17,-6 -13,-16 0,-16Z" transform="translate(3,6)" fill="#000" opacity="0.4" filter="url(#kf-g-soft)" />
          <path d="M0,-16 C13,-16 17,-6 10,6 C6,12 2,17 0,19 C-2,17 -6,12 -10,6 C-17,-6 -13,-16 0,-16Z" filter="url(#kf-g-tortoise)" />
        </g>
      </g>
    </svg>
  )
}

function boardPath() {
  const a = boardHalf(NUT)
  const b = boardHalf(BOARD_END)
  return `M${NUT},${CY - a} L${BOARD_END},${CY - b} Q${BOARD_END + 6},${CY} ${BOARD_END},${CY + b} L${NUT},${CY + a} Z`
}

function bodyPath() {
  const top = CY - boardHalf(960) - 2
  const bottom = CY + boardHalf(960) + 2
  return `M962,${top} C928,${top - 30} 922,70 952,-12 L1700,-12 L1700,${H + 12} L952,${H + 12} C922,${H - 70} 928,${bottom + 30} 962,${bottom} Z`
}

function headPath() {
  return `M${NUT},${CY - 54} L${NUT - 14},${CY - 66} C150,${CY - 76} 90,${CY - 92} 42,${CY - 100} Q18,${CY - 102} 14,${CY - 78} L14,${CY + 78} Q18,${CY + 102} 42,${CY + 100} C90,${CY + 92} 150,${CY + 76} ${NUT - 14},${CY + 66} L${NUT},${CY + 54} Z`
}

/* 3 + 3 headstock: D and G posts nearest the nut, the two E strings farthest. */
function postOf(s: number) {
  const x = { 1: 48, 2: 98, 3: 148, 4: 148, 5: 98, 6: 48 }[s]!
  return { x, y: s <= 3 ? CY - 62 : CY + 62 }
}

function Tuner({ string, cents, note }: { string: number; cents: number; note: number }) {
  const post = postOf(string)
  const up = string <= 3
  const y = up ? CY - 128 : CY + 128
  /* The key turns as the string's pitch changes. */
  const turn = ((note * 100 + cents) % 360) * 3
  return (
    <g>
      <rect x={post.x - 4} y={Math.min(post.y, y)} width="8" height={Math.abs(y - post.y)} fill="url(#kf-g-chrome)" />
      <g style={{ transform: `translate(${post.x}px, ${y}px)` }}>
        <g style={{ transform: `scaleX(${0.55 + 0.45 * Math.abs(Math.cos((turn * Math.PI) / 180))})`, transition: "transform 500ms cubic-bezier(.2,.8,.2,1)" }}>
          <rect x="-15" y="-19" width="30" height="38" rx="11" fill="url(#kf-g-chrome)" stroke="#55575b" strokeWidth="1" />
          <rect x="-9" y="-13" width="18" height="26" rx="7" fill="#fff" opacity="0.18" />
        </g>
      </g>
      <circle cx={post.x} cy={up ? CY - 92 : CY + 92} r="9" fill="url(#kf-g-chrome)" stroke="#444" strokeWidth="0.8" />
    </g>
  )
}

function Rosette() {
  const cx = 1262
  return (
    <g>
      <circle cx={cx} cy={CY} r="134" fill="none" stroke="#2b1a0e" strokeWidth="3" />
      <circle cx={cx} cy={CY} r="126" fill="none" stroke="#e9dcc0" strokeWidth="5" />
      <circle cx={cx} cy={CY} r="126" fill="none" stroke="#6e3d1c" strokeWidth="5" strokeDasharray="3 3" />
      <circle cx={cx} cy={CY} r="120" fill="none" stroke="#2d6b5e" strokeWidth="3" strokeDasharray="2 4" />
      <circle cx={cx} cy={CY} r="114" fill="none" stroke="#2b1a0e" strokeWidth="3" />
      <circle cx={cx} cy={CY} r="104" fill="url(#kf-g-hole)" />
      <path d={`M${cx - 92},${CY - 44} L${cx + 92},${CY - 44}`} stroke="#3a2614" strokeOpacity="0.5" strokeWidth="6" />
      <circle cx={cx} cy={CY} r="104" fill="none" stroke="#000" strokeOpacity="0.6" strokeWidth="6" />
    </g>
  )
}

function Pickups({ instrument }: { instrument: Instrument }) {
  const single = instrument === "electric-clean"
  return (
    <g>
      <path d="M1150,-12 L1500,-12 L1500,90 C1460,120 1440,150 1470,200 L1480,470 L1150,470 C1120,380 1140,300 1150,240 C1160,170 1130,80 1150,-12Z" fill={instrument === "electric-lead" ? "#0d0d0e" : "#f3efe6"} opacity="0.96" />
      {[1215, 1390].map(x => (
        <g key={x} transform={`translate(${x}, ${CY})`}>
          <rect x={single ? -14 : -34} y="-86" width={single ? 28 : 68} height="172" rx={single ? 13 : 6} fill={single ? "#f6f4ee" : "#151516"} stroke="#000" strokeOpacity="0.5" />
          {[1, 2, 3, 4, 5, 6].map(s => (
            <g key={s}>
              <circle cx={single ? 0 : -16} cy={stringY(s, x) - CY} r="4.2" fill="url(#kf-g-chrome)" />
              {!single && <circle cx="16" cy={stringY(s, x) - CY} r="4.2" fill="url(#kf-g-chrome)" />}
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

function Bridge({ electric, nylon }: { electric: boolean; nylon: boolean }) {
  if (electric) {
    return (
      <g>
        <rect x={SADDLE - 16} y={CY - 80} width="34" height="160" rx="8" fill="url(#kf-g-chrome)" stroke="#4a4c50" />
        {[1, 2, 3, 4, 5, 6].map(s => <rect key={s} x={SADDLE - 6} y={stringY(s, SADDLE) - 4} width="12" height="8" rx="2" fill="#bfc1c4" stroke="#55575b" strokeWidth="0.6" />)}
        <rect x={SADDLE + 64} y={CY - 84} width="30" height="168" rx="12" fill="url(#kf-g-chrome)" stroke="#4a4c50" />
      </g>
    )
  }
  const d = `M${SADDLE - 36},${CY - 74} C${SADDLE - 36},${CY - 98} ${SADDLE + 90},${CY - 106} ${SADDLE + 90},${CY - 84} L${SADDLE + 90},${CY + 84} C${SADDLE + 90},${CY + 106} ${SADDLE - 36},${CY + 98} ${SADDLE - 36},${CY + 74} Z`
  return (
    <g>
      <path d={d} transform="translate(3,8)" fill="#000" opacity="0.45" filter="url(#kf-g-shadow)" />
      <path d={d} fill="#2a170c" />
      <path d={d} filter="url(#kf-g-rosewood)" opacity="0.9" />
      <rect x={SADDLE - 3} y={CY - 70} width="6" height="140" rx="3" fill="url(#kf-g-bone)" />
      {!nylon && [1, 2, 3, 4, 5, 6].map(s => (
        <g key={s} transform={`translate(${SADDLE + 40}, ${stringY(s, SADDLE)})`}>
          <circle r="7" fill="#efe7d6" stroke="#8a7a5c" strokeWidth="0.8" />
          <circle r="2.6" fill="#5f8f8a" />
        </g>
      ))}
      {nylon && <rect x={SADDLE + 30} y={CY - 72} width="26" height="144" rx="4" fill="#e9dcc0" opacity="0.92" />}
    </g>
  )
}

/* ---------- Readout over the instrument ---------- */

export function GuitarReadout() {
  const api = useGuitar()
  const status = useGuitarState(s => s.status)
  const now = useGuitarState(s => s.now)
  const capo = useGuitarState(s => s.capo)
  const tuning = useGuitarState(s => s.tuning)
  const notes = useGuitarState(s => s.tuningNotes)
  return (
    <>
      <div className="relative z-10 flex items-end justify-between gap-6 px-6 pt-5 pb-2">
      <div className="pointer-events-none flex min-w-0 items-baseline gap-4 text-white">
        <GuitarStatus className="flex items-center gap-2 text-[12px] font-medium tracking-wide text-white/60">
          <span className={cn("size-1.5 rounded-full", status === "playing" ? "bg-emerald-400" : status === "loading" || status === "listening" ? "bg-amber-300" : status === "silent" ? "bg-white/30" : "bg-white/60")} />
          {status === "playing" ? (now.title || "Playing") : status === "loading" ? "Getting ready" : status === "listening" ? "Listening to each string" : status === "silent" ? "Sound is off" : "Ready"}
          {status === "playing" && now.bars > 0 && <span className="tabular-nums text-white/40">· bar {now.bar} of {now.bars}{now.section && now.section !== "song" ? ` · ${now.section}` : ""}</span>}
        </GuitarStatus>
        <div className="order-first min-w-[2ch] text-[30px] leading-none font-semibold tracking-tight text-white">{now.chord || <span className="text-white/25">–</span>}</div>
      </div>
      <div className="pointer-events-none shrink-0 pb-0.5 text-right text-[12px] font-medium text-white/50 tabular-nums">
        {tuning === "custom" ? "Custom" : TUNINGS[tuning]?.label}<span className="text-white/35"> · {notes.map(n => noteName(n).replace(/-?\d+$/, "")).join(" ")}</span>
        {capo > 0 && <span className="text-white/70"> · capo {capo}</span>}
      </div>
      </div>
      {status === "silent" && (
        <div className="absolute inset-x-0 bottom-5 flex justify-center">
          <Button onClick={() => { void api.turnOnSound() }} className="shadow-lg">Turn on sound</Button>
        </div>
      )}
    </>
  )
}

/* ---------- Controls: every one is a UI SDK component an agent can also use ---------- */

function Knob({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <Slider value={value} min={min} max={max} step={step} onValueChange={next => onChange(next as number)} format={format ?? (v => String(v))} aria-label={label} className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[12.5px] leading-none font-medium">{label}</span>
        <SliderValue className="text-[12px] leading-none text-muted-foreground tabular-nums" />
      </div>
      <SliderControl>
        <SliderTrack>
          <SliderIndicator />
          <SliderThumb aria-label={label} />
        </SliderTrack>
      </SliderControl>
    </Slider>
  )
}

const pct = (v: number) => `${Math.round(v * 100)}%`
const signed = (v: number) => (v === 0 ? "0" : `${v > 0 ? "+" : ""}${Math.round(v * 10)}`)

export function GuitarControls({ className }: { className?: string }) {
  const api = useGuitar()
  const s = useGuitarState()
  const instruments = Object.entries(INSTRUMENTS).map(([value, item]) => ({ value, label: item.label }))
  const tunings = [...Object.entries(TUNINGS).map(([value, item]) => ({ value, label: item.label })), ...(s.tuning === "custom" ? [{ value: "custom", label: "Custom" }] : [])]
  return (
    <div className={cn("grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4", className)}>
      <Select<string, false> value={s.instrument} items={instruments} onValueChange={value => { if (value) api.setInstrument(value as string) }}>
        <div className="flex flex-col gap-1.5">
          <span className="text-[12.5px] leading-none font-medium">Guitar</span>
          <SelectTrigger aria-label="Guitar"><SelectValue /></SelectTrigger>
        </div>
        <SelectContent>
          {instruments.map(item => <SelectItem key={item.value} value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}
        </SelectContent>
      </Select>
      <Select<string, false> value={s.tuning} items={tunings} onValueChange={value => { if (value && value !== "custom") api.setTuning(value as string) }}>
        <div className="flex flex-col gap-1.5">
          <span className="text-[12.5px] leading-none font-medium">Tuning</span>
          <SelectTrigger aria-label="Tuning"><SelectValue /></SelectTrigger>
        </div>
        <SelectContent>
          {tunings.map(item => <SelectItem key={item.value} value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}
        </SelectContent>
      </Select>
      <Knob label="Capo" value={s.capo} min={0} max={12} step={1} onChange={v => api.setCapo(v)} format={v => (v ? `Fret ${v}` : "Off")} />
      <Knob label="Tempo" value={s.tempo} min={40} max={220} step={1} onChange={v => api.setTempo(v)} format={v => `${v} bpm`} />

      <Knob label="Bass" value={s.tone.bass} min={-1} max={1} step={0.1} onChange={v => api.setTone({ bass: v })} format={signed} />
      <Knob label="Middle" value={s.tone.mid} min={-1} max={1} step={0.1} onChange={v => api.setTone({ mid: v })} format={signed} />
      <Knob label="Treble" value={s.tone.treble} min={-1} max={1} step={0.1} onChange={v => api.setTone({ treble: v })} format={signed} />
      <Knob label="Volume" value={s.tone.volume} min={0} max={1} step={0.05} onChange={v => api.setVolume(v)} format={pct} />

      <Knob label="Drive" value={s.tone.drive} min={0} max={1} step={0.05} onChange={v => api.setEffects({ drive: v })} format={pct} />
      <Knob label="Chorus" value={s.tone.chorus} min={0} max={1} step={0.05} onChange={v => api.setEffects({ chorus: v })} format={pct} />
      <Knob label="Delay" value={s.tone.delay} min={0} max={1} step={0.05} onChange={v => api.setEffects({ delay: v })} format={pct} />
      <Knob label="Room" value={s.tone.reverb} min={0} max={1} step={0.05} onChange={v => api.setEffects({ reverb: v })} format={pct} />

      <Knob label="Strum speed" value={s.tone.strumSpeed} min={4} max={60} step={1} onChange={v => api.setFeel({ strumSpeed: v })} format={v => `${v} ms`} />
      <Knob label="Human feel" value={s.tone.humanize} min={0} max={1} step={0.05} onChange={v => api.setFeel({ humanize: v })} format={pct} />
      <Knob label="Pick and fret noise" value={s.tone.noise} min={0} max={1} step={0.05} onChange={v => api.setFeel({ noise: v })} format={pct} />
      <Knob label="Swing" value={s.swing} min={0} max={0.4} step={0.02} onChange={v => api.setSwing(v)} format={v => (v ? pct(v / 0.4) : "Straight")} />
    </div>
  )
}

/* ---------- What the ears heard ---------- */

export function GuitarHeard({ className }: { className?: string }) {
  const heard = useGuitarState(s => s.heard)
  const check = useGuitarState(s => s.tuningCheck)
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1.5">
        <span className="text-[12.5px] leading-none font-medium">What it heard</span>
        <p className="text-[13px] leading-snug text-muted-foreground">{heard ? heard.summary : "Play something and the guitar reports what came out: pitch, timing and level."}</p>
      </div>
      {heard && (
        <div className="grid grid-cols-3 gap-3">
          {[["Pitch", `${Math.round(heard.pitchAccuracy * 100)}%`], ["Timing", `${heard.timingErrorMs} ms`], ["Peak", `${heard.peakDb} dB`]].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-muted/60 px-3 py-2">
              <div className="text-[11.5px] leading-tight text-muted-foreground">{label}</div>
              <div className="text-[15px] leading-tight font-semibold tabular-nums">{value}</div>
            </div>
          ))}
        </div>
      )}
      {check && (
        <div className="grid grid-cols-6 gap-2">
          {check.map(reading => {
            const off = reading.centsOff ?? 0
            const ok = reading.centsOff !== null && Math.abs(off) <= 4
            return (
              <div key={reading.string} className="flex flex-col items-center gap-1 rounded-lg bg-muted/60 py-2">
                <span className="text-[11.5px] leading-tight text-muted-foreground">{reading.target.replace(/\d+$/, "")}</span>
                <span className={cn("text-[13px] leading-tight font-semibold tabular-nums", ok ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>{reading.centsOff === null ? "?" : `${off > 0 ? "+" : ""}${off}¢`}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** The whole lab piece: the instrument on its stage, controls and ears below. */
export function GuitarLab({ className, children, ...props }: React.ComponentProps<typeof Guitar> & { children?: React.ReactNode }) {
  return (
    <Guitar className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_90%_at_60%_40%,#2a211b_0%,#120e0b_55%,#080706_100%)] pb-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <GuitarReadout />
        <GuitarInstrument className="mt-1" />
      </div>
      {children}
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <GuitarControls />
        <GuitarHeard />
      </div>
    </Guitar>
  )
}
