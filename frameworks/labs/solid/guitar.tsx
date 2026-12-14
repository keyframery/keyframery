import { createContext, createMemo, createSignal, createUniqueId, omit, onSettled, Repeat, Show, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"
import { usePart, usePrimitive, type PrimitiveHandle, type PartProps } from "@ui-sdk/solid/primitive"

import { BODY, BUTTON, FINISH, LIFT, PICK_REST, SETS, SHADOW, TAIL, followNotes, sw } from "@/labs/guitar/instrument"
import { guitar, INSTRUMENTS, TUNINGS, type GuitarOptions, type GuitarState } from "@/labs/guitar/core"
import { noteName } from "@/labs/guitar/theory"
import {
  between, boardEndMm, boardHalf, BUTTON_Y, CY, fretX, H, K, NUT, PICK_X, post, px, py, SADDLE, SCALE, SOUNDHOLE, stringY, stringYmm, W,
} from "@/labs/guitar/geometry"
import { Button } from "../../solid/button"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "../../solid/select"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "../../solid/slider"
import { cn } from "../../solid/lib/utils"

const GuitarContext = createContext<{ handle: PrimitiveHandle<typeof guitar>, state: () => GuitarState }>()

export function useGuitar() {
  return useContext(GuitarContext).handle.api
}

export function useGuitarState<T = GuitarState>(select: (value: GuitarState) => T = value => value as unknown as T) {
  const { state } = useContext(GuitarContext)
  return createMemo(() => select(state()))
}

type GuitarProps = GuitarOptions & { class?: string; children?: JSX.Element }

export function Guitar(props: GuitarProps) {
  const handle = usePrimitive(guitar, () => ({
    label: props.label, sampleBase: props.sampleBase,
    defaultInstrument: props.defaultInstrument, defaultTuning: props.defaultTuning,
  }))
  const [state, setState] = createSignal(handle.instance.get())
  onSettled(() => {
    const update = () => setState(handle.instance.get())
    update()
    return handle.instance.subscribe(update)
  })
  const rest = omit(props, "label", "sampleBase", "defaultInstrument", "defaultTuning")
  return <GuitarContext value={{ handle, state }}>{usePart(handle, "root", undefined, rest, "section")}</GuitarContext>
}

function GuitarStatus(props: PartProps<"div">) {
  return usePart(guitar, "status", undefined, props, "div")
}

/* ---------- The instrument: a studio photograph of the guitar, with everything that moves drawn on top ---------- */

/* The photograph (scripts/guitar-render.py) and this overlay share src/labs/guitar/geometry.ts, so each string
   leaves its tuner post, crosses the nut and lands on the saddle exactly where the picture puts them. */

export function GuitarInstrument(props: { class?: string; lookBase?: string }) {
  const api = useGuitar()
  const instrument = useGuitarState(s => s.instrument)
  const capo = useGuitarState(s => s.capo)
  const held = useGuitarState(s => s.held)
  const chord = useGuitarState(s => s.now.chord)
  const tuningNotes = useGuitarState(s => s.tuningNotes)
  const detune = useGuitarState(s => s.detune)
  const finish = createMemo(() => FINISH[instrument()])
  const body = createMemo(() => BODY[finish()])
  const set = createMemo(() => SETS[body()])
  const id = createUniqueId().replace(/:/g, "")
  const lenses = [] as (SVGPathElement | null)[]
  let pick!: SVGGElement
  const pickX = createMemo(() => px(PICK_X[body()]))
  const boardEnd = createMemo(() => px(boardEndMm(body())))
  const tail = createMemo(() => px(TAIL[body()]))

  onSettled(() => followNotes(api.onNote, lenses, pick, pickX))

  const capoX = createMemo(() => capo() > 0 ? fretX(capo()) - (fretX(capo()) - fretX(capo() - 1)) * 0.3 : NUT - 80)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} class={cn("block h-auto w-full select-none", props.class)} role="img" aria-label={`${INSTRUMENTS[instrument()].label}, ${tuningNotes().map(noteName).join(" ")}${capo() ? `, capo ${capo()}` : ""}`}>
      <defs>
        <filter id={`${id}-soft`} x="-5%" y="-200%" width="110%" height="500%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <filter id={`${id}-drop`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
        <filter id={`${id}-tortoise`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="4" seed="4" />
          <feColorMatrix values="0 0 0 0.95 -0.3  0 0 0 0.48 -0.17  0 0 0 0.14 -0.04  0 0 0 0 0.97" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <pattern id={`${id}-wound`} width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(70)">
          <rect width="2.2" height="2.2" fill={set().windA} />
          <rect width="0.8" height="2.2" fill={set().windB} />
        </pattern>
        <linearGradient id={`${id}-rubber`} x1="0" x2="1">
          <stop offset="0" stop-color="#3a3a3d" />
          <stop offset="0.45" stop-color="#18181a" />
          <stop offset="1" stop-color="#060607" />
        </linearGradient>
        <linearGradient id={`${id}-chrome`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fbfbfb" />
          <stop offset="0.5" stop-color="#8d9095" />
          <stop offset="1" stop-color="#e3e4e6" />
        </linearGradient>
        <mask id={`${id}-top`}>
          <rect width={W} height={H} fill="#fff" />
          {body() !== "electric" && <circle cx={px(SOUNDHOLE.x)} cy={CY} r={SOUNDHOLE.r * K} fill="#000" />}
        </mask>
      </defs>

      {/* The photograph */}
      <image href={`${props.lookBase ?? "/labs/guitar/look"}/${finish()}.webp`} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />

      {/* Tuner buttons: each turns as its string's pitch moves */}
      {[1, 2, 3, 4, 5, 6].map(s => <Tuner string={s} cents={detune()[6 - s]} note={tuningNotes()[6 - s]} href={`${props.lookBase ?? "/labs/guitar/look"}/button.webp`} />)}

      {/* String shadows: close on the fretboard, dropped further on the top */}
      <g opacity="0.42" filter={`url(#${id}-soft)`}>
        {[1, 2, 3, 4, 5, 6].map(s => {
          const d = LIFT.board * SHADOW * K
          return <line x1={NUT} y1={stringY(s, NUT) + d} x2={boardEnd()} y2={stringY(s, boardEnd()) + d} stroke="#000" stroke-width={sw(set().gauge[s - 1]) + 0.8} />
        })}
      </g>
      <g opacity="0.3" filter={`url(#${id}-soft)`} mask={`url(#${id}-top)`}>
        {[1, 2, 3, 4, 5, 6].map(s => {
          const d = LIFT.top * SHADOW * K
          return <line x1={boardEnd()} y1={stringY(s, boardEnd()) + d} x2={SADDLE} y2={stringY(s, SADDLE) + d * 0.6} stroke="#000" stroke-width={sw(set().gauge[s - 1]) + 1.2} />
        })}
      </g>

      {/* Strings: post to nut, nut to saddle, saddle to where they're anchored; a ringing string blurs */}
      {[6, 5, 4, 3, 2, 1].map(s => {
        const wound = s >= set().wound
        const color = wound ? `url(#${id}-wound)` : set().plain
        const p = post(s)
        const w = sw(set().gauge[s - 1])
        const yNut = stringY(s, NUT)
        const ySad = stringY(s, SADDLE)
        const yTail = py(stringYmm(s, SCALE) * (body() === "electric" ? 0.92 : 1))
        const toward = p.y < CY ? 1 : -1
        return (
          <g>
            <circle cx={p.x} cy={p.y} r={3.6 * K} fill="none" stroke={wound ? set().windB : set().plain} stroke-opacity="0.9" stroke-width={w + 0.6} />
            <circle cx={p.x} cy={p.y} r={3.6 * K - w} fill="none" stroke={wound ? set().windA : "#ffffff"} stroke-opacity="0.55" stroke-width="0.7" />
            <line x1={p.x} y1={p.y + toward * 3.4 * K} x2={NUT} y2={yNut} stroke={color} stroke-width={w} stroke-linecap="round" />
            <line x1={NUT} y1={yNut} x2={SADDLE} y2={ySad} stroke={color} stroke-width={w} />
            <line x1={NUT} y1={yNut - w * 0.28} x2={SADDLE} y2={ySad - w * 0.28} stroke="#fff" stroke-opacity={wound ? 0.22 : set().shine} stroke-width={Math.max(0.35, w * 0.3)} />
            <line x1={SADDLE} y1={ySad} x2={tail()} y2={yTail} stroke={color} stroke-width={w} stroke-linecap="round" />
            <path ref={el => { lenses[s - 1] = el }} fill={wound ? set().windA : set().plain} fill-opacity="0.3" />
          </g>
        )
      })}

      {/* Capo */}
      <g style={{ transform: `translateX(${capoX()}px)`, transition: "transform 420ms cubic-bezier(.2,.8,.2,1), opacity 200ms", opacity: capo() > 0 ? 1 : 0 }}>
        <rect x="-4" y={CY - boardHalf(capoX()) - 7} width="13" height={boardHalf(capoX()) * 2 + 14} rx="6" fill="#000" opacity="0.45" filter={`url(#${id}-drop)`} />
        <rect x="-6" y={CY - boardHalf(capoX()) - 9} width="12" height={boardHalf(capoX()) * 2 + 18} rx="6" fill={`url(#${id}-rubber)`} />
        <rect x="-8" y={CY - boardHalf(capoX()) - 26} width="16" height="20" rx="5" fill={`url(#${id}-chrome)`} stroke="#4a4c50" stroke-width="0.6" />
      </g>

      {/* Fingers: where the hand presses each string now */}
      <Repeat count={6}>{index => {
        const fret = () => held()[index] ?? 0
        const x = () => fret() > 0 ? between(fret()) : NUT - 12
        const y = () => stringY(6 - index, fret() > 0 ? x() : NUT)
        return (
          <Show when={held()[index] !== null}>
            <g style={{ transform: `translate(${x()}px, ${y()}px)`, transition: "transform 90ms ease-out" }}>
              {fret() > 0
                ? <>
                    <circle r="7.6" cy="1.6" fill="#000" opacity="0.4" filter={`url(#${id}-drop)`} />
                    <circle r="6.8" fill="#f6f2ea" />
                    <circle r="6.8" fill="none" stroke="#000" stroke-opacity="0.18" stroke-width="0.8" />
                  </>
                : <circle r="4.6" fill="none" stroke="#f6f2ea" stroke-opacity="0.9" stroke-width="1.6" />}
            </g>
          </Show>
        )
      }}</Repeat>

      {/* Strings the chord leaves out */}
      {chord() && held().map((fret, index) => fret === null && (
        <g transform={`translate(${NUT - 12}, ${stringY(6 - index, NUT)})`} stroke="#f6f2ea" stroke-opacity="0.85" stroke-width="1.5" stroke-linecap="round">
          <line x1="-3.4" y1="-3.4" x2="3.4" y2="3.4" />
          <line x1="-3.4" y1="3.4" x2="3.4" y2="-3.4" />
        </g>
      ))}

      {/* The pick */}
      <g ref={pick} style={{ transform: `translate(0px, ${PICK_REST}px)`, transition: "transform 420ms cubic-bezier(.2,.8,.2,1)" }}>
        <g transform={`translate(${pickX()}, ${CY}) rotate(-24) scale(1.35)`}>
          <path d="M0,-16 C13,-16 17,-6 10,6 C6,12 2,17 0,19 C-2,17 -6,12 -10,6 C-17,-6 -13,-16 0,-16Z" transform="translate(4,7)" fill="#000" opacity="0.45" filter={`url(#${id}-drop)`} />
          <path d="M0,-16 C13,-16 17,-6 10,6 C6,12 2,17 0,19 C-2,17 -6,12 -10,6 C-17,-6 -13,-16 0,-16Z" filter={`url(#${id}-tortoise)`} />
          <path d="M0,-16 C13,-16 17,-6 10,6 C6,12 2,17 0,19 C-2,17 -6,12 -10,6 C-17,-6 -13,-16 0,-16Z" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="0.8" />
        </g>
      </g>
    </svg>
  )
}

function Tuner(props: { string: number; cents: number; note: number; href: string }) {
  const p = post(props.string)
  const y = p.y < CY ? py(-BUTTON_Y) : py(BUTTON_Y)
  /* The key turns as the string's pitch changes: face on, then edge on. */
  const turn = () => props.note * 40 + props.cents * 2.4
  const squeeze = () => 0.34 + 0.66 * Math.abs(Math.cos((turn() * Math.PI) / 180))
  return (
    <g style={{ transform: `translate(${p.x}px, ${y}px)` }}>
      <g style={{ transform: `scaleX(${squeeze().toFixed(5)})`, transition: "transform 500ms cubic-bezier(.2,.8,.2,1)" }}>
        <image href={props.href} x={-BUTTON / 2} y={-BUTTON / 2} width={BUTTON} height={BUTTON} />
      </g>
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
      <div class="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start px-5 pt-4">
        <GuitarStatus class="flex items-center gap-2.5 text-[12.5px] leading-none font-medium text-white/70">
          <span class={cn("size-1.5 rounded-full", status() === "playing" ? "bg-emerald-400" : status() === "loading" || status() === "listening" ? "bg-amber-300" : status() === "silent" ? "bg-white/30" : "bg-white/55")} />
          {now().chord && <span class="min-w-[2ch] font-semibold text-white">{now().chord}</span>}
          <span>{status() === "playing" ? (now().title || "Playing") : status() === "loading" ? "Getting ready" : status() === "listening" ? "Listening to each string" : status() === "silent" ? "Sound is off" : "Ready"}</span>
          {status() === "playing" && now().bars > 0 && <span class="tabular-nums text-white/40">bar {now().bar} of {now().bars}{now().section && now().section !== "song" ? ` · ${now().section}` : ""}</span>}
        </GuitarStatus>
        <div class="ml-5 hidden border-l border-white/10 pl-5 text-[12.5px] leading-none font-medium text-white/45 tabular-nums sm:block">
          {tuning() === "custom" ? "Custom" : TUNINGS[tuning()]?.label}<span class="text-white/30"> · {notes().map(n => noteName(n).replace(/-?\d+$/, "")).join(" ")}</span>
          {capo() > 0 && <span class="text-white/70"> · capo {capo()}</span>}
        </div>
      </div>
      {status() === "silent" && (
        <div class="absolute bottom-3 left-3 z-10 sm:bottom-5 sm:left-5">
          <Button size="sm" onClick={() => { void api.turnOnSound() }} class="shadow-lg">Turn on sound</Button>
        </div>
      )}
    </>
  )
}

/* ---------- Controls: every one is a UI SDK component an agent can also use ---------- */

function Knob(props: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <Slider value={props.value} min={props.min} max={props.max} step={props.step} onValueChange={next => props.onChange(next as number)} format={props.format ?? (v => String(v))} aria-label={props.label} class="min-w-0">
      <div class="flex items-baseline justify-between gap-2">
        <span class="truncate text-[12.5px] leading-none font-medium">{props.label}</span>
        <SliderValue class="text-[12px] leading-none text-muted-foreground tabular-nums" />
      </div>
      <SliderControl>
        <SliderTrack>
          <SliderIndicator />
          <SliderThumb aria-label={props.label} />
        </SliderTrack>
      </SliderControl>
    </Slider>
  )
}

const pct = (v: number) => `${Math.round(v * 100)}%`
const signed = (v: number) => (v === 0 ? "0" : `${v > 0 ? "+" : ""}${Math.round(v * 10)}`)

export function GuitarControls(props: { class?: string }) {
  const api = useGuitar()
  const s = useGuitarState()
  const instruments = Object.entries(INSTRUMENTS).map(([value, item]) => ({ value, label: item.label }))
  const tunings = createMemo(() => [...Object.entries(TUNINGS).map(([value, item]) => ({ value, label: item.label })), ...(s().tuning === "custom" ? [{ value: "custom", label: "Custom" }] : [])])
  return (
    <div class={cn("grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4", props.class)}>
      <Select value={s().instrument} items={instruments} onValueChange={value => { if (value) api.setInstrument(value as string) }}>
        <div class="flex flex-col gap-1.5">
          <span class="text-[12.5px] leading-none font-medium">Guitar</span>
          <SelectTrigger aria-label="Guitar"><SelectValue /></SelectTrigger>
        </div>
        <SelectContent>
          {instruments.map(item => <SelectItem value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={s().tuning} items={tunings()} onValueChange={value => { if (value && value !== "custom") api.setTuning(value as string) }}>
        <div class="flex flex-col gap-1.5">
          <span class="text-[12.5px] leading-none font-medium">Tuning</span>
          <SelectTrigger aria-label="Tuning"><SelectValue /></SelectTrigger>
        </div>
        <SelectContent>
          {tunings().map(item => <SelectItem value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}
        </SelectContent>
      </Select>
      <Knob label="Capo" value={s().capo} min={0} max={12} step={1} onChange={v => api.setCapo(v)} format={v => (v ? `Fret ${v}` : "Off")} />
      <Knob label="Tempo" value={s().tempo} min={40} max={220} step={1} onChange={v => api.setTempo(v)} format={v => `${v} bpm`} />

      <Knob label="Bass" value={s().tone.bass} min={-1} max={1} step={0.1} onChange={v => api.setTone({ bass: v })} format={signed} />
      <Knob label="Middle" value={s().tone.mid} min={-1} max={1} step={0.1} onChange={v => api.setTone({ mid: v })} format={signed} />
      <Knob label="Treble" value={s().tone.treble} min={-1} max={1} step={0.1} onChange={v => api.setTone({ treble: v })} format={signed} />
      <Knob label="Volume" value={s().tone.volume} min={0} max={1} step={0.05} onChange={v => api.setVolume(v)} format={pct} />

      <Knob label="Drive" value={s().tone.drive} min={0} max={1} step={0.05} onChange={v => api.setEffects({ drive: v })} format={pct} />
      <Knob label="Chorus" value={s().tone.chorus} min={0} max={1} step={0.05} onChange={v => api.setEffects({ chorus: v })} format={pct} />
      <Knob label="Delay" value={s().tone.delay} min={0} max={1} step={0.05} onChange={v => api.setEffects({ delay: v })} format={pct} />
      <Knob label="Room" value={s().tone.reverb} min={0} max={1} step={0.05} onChange={v => api.setEffects({ reverb: v })} format={pct} />

      <Knob label="Strum speed" value={s().tone.strumSpeed} min={4} max={60} step={1} onChange={v => api.setFeel({ strumSpeed: v })} format={v => `${v} ms`} />
      <Knob label="Human feel" value={s().tone.humanize} min={0} max={1} step={0.05} onChange={v => api.setFeel({ humanize: v })} format={pct} />
      <Knob label="Pick and fret noise" value={s().tone.noise} min={0} max={1} step={0.05} onChange={v => api.setFeel({ noise: v })} format={pct} />
      <Knob label="Swing" value={s().swing} min={0} max={0.4} step={0.02} onChange={v => api.setSwing(v)} format={v => (v ? pct(v / 0.4) : "Straight")} />
    </div>
  )
}

/* ---------- What the ears heard ---------- */

export function GuitarHeard(props: { class?: string }) {
  const heard = useGuitarState(s => s.heard)
  const check = useGuitarState(s => s.tuningCheck)
  return (
    <div class={cn("flex flex-col gap-4", props.class)}>
      <div class="flex flex-col gap-1.5">
        <span class="text-[12.5px] leading-none font-medium">What it heard</span>
        <p class="text-[13px] leading-snug text-muted-foreground">{heard() ? heard()!.summary : "Play something and the guitar reports what came out: pitch, timing and level."}</p>
      </div>
      {heard() && (
        <div class="grid grid-cols-3 gap-3">
          {[["Pitch", `${Math.round(heard()!.pitchAccuracy * 100)}%`], ["Timing", `${heard()!.timingErrorMs} ms`], ["Peak", `${heard()!.peakDb} dB`]].map(([label, value]) => (
            <div class="rounded-lg bg-muted/60 px-3 py-2">
              <div class="text-[11.5px] leading-tight text-muted-foreground">{label}</div>
              <div class="text-[15px] leading-tight font-semibold tabular-nums">{value}</div>
            </div>
          ))}
        </div>
      )}
      {check() && (
        <div class="grid grid-cols-6 gap-2">
          {check()!.map(reading => {
            const off = reading.centsOff ?? 0
            const ok = reading.centsOff !== null && Math.abs(off) <= 4
            return (
              <div class="flex flex-col items-center gap-1 rounded-lg bg-muted/60 py-2">
                <span class="text-[11.5px] leading-tight text-muted-foreground">{reading.target.replace(/\d+$/, "")}</span>
                <span class={cn("text-[13px] leading-tight font-semibold tabular-nums", ok ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>{reading.centsOff === null ? "?" : `${off > 0 ? "+" : ""}${off}¢`}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** The whole lab piece: the instrument on its stage, controls and ears below. */
export function GuitarLab(props: GuitarProps & { lookBase?: string }) {
  const rest = omit(props, "class", "lookBase", "children")
  return (
    <Guitar class={cn("flex flex-col gap-6", props.class)} {...rest}>
      <div class="relative overflow-hidden rounded-2xl bg-[#0d0d0e] bg-[radial-gradient(90%_140%_at_18%_0%,#2b2b2e_0%,#151517_48%,#0b0b0c_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <GuitarReadout />
        <GuitarInstrument lookBase={props.lookBase} />
      </div>
      {props.children}
      <div class="grid gap-8 lg:grid-cols-[1fr_320px]">
        <GuitarControls />
        <GuitarHeard />
      </div>
    </Guitar>
  )
}
