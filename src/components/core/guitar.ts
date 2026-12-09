/* Guitar, as a UI SDK primitive. Every setting and every way of playing is an api method listed in
   `agent.actions`, so an AI agent drives it through `@ui-sdk/core/agent` the way it drives a
   select: `act({ steps: [{ ref: "Guitar", action: "playSong", args: [song] }] })`. Playing methods
   resolve with what the guitar's ears heard, so the agent can check its own playing. */

import { definePrimitive } from "@ui-sdk/core"

import {
  DEFAULT_TONE, GuitarEngine, INSTRUMENTS, type HeardReport, type Instrument, type PlayedNote, type ToneSettings, type TuningReading,
} from "@/components/core/guitar-audio"
import {
  TUNINGS, type GuitarEvent, type NoteEvent, type Song, type Technique, compileSong, midiOf, noteName, parseFrets, parseTab,
  resolveTuning, voiceChord, voicingNotes, beatTime, type Voicing,
} from "@/components/core/guitar-theory"

export type GuitarStatus = "silent" | "ready" | "loading" | "playing" | "listening"

export type GuitarOptions = {
  label?: string
  /** Where the recordings live. */
  sampleBase?: string
  defaultInstrument?: Instrument
  defaultTuning?: string
}

export type GuitarState = {
  label: string
  status: GuitarStatus
  instrument: Instrument
  tuning: string
  /** Open strings, low E first, as MIDI numbers. */
  tuningNotes: number[]
  /** Cents each string is off, low E first. */
  detune: number[]
  capo: number
  tempo: number
  swing: number
  tone: ToneSettings
  /** The chord or note showing on the neck, and where the song is. */
  now: { title: string; chord: string; section: string; bar: number; bars: number }
  /** Frets held per string, low E first, null for open or unplayed. */
  held: (number | null)[]
  heard: HeardReport | null
  tuningCheck: TuningReading[] | null
  /** What the agent reads in `snapshot`. */
  value: Record<string, unknown>
}

const describe = (state: Omit<GuitarState, "value">) => ({
  instrument: state.instrument,
  tuning: state.tuning,
  strings: state.tuningNotes.map(noteName).join(" "),
  detuneCents: state.detune,
  capo: state.capo,
  tempo: state.tempo,
  status: state.status,
  ...(state.now.title ? { playing: state.now.title } : {}),
})

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const num = (value: unknown, name: string) => {
  const n = typeof value === "string" ? Number(value) : value
  if (typeof n !== "number" || !Number.isFinite(n)) throw new Error(`${name} must be a number`)
  return n
}

type PlayResult = { ok: true; heard: HeardReport; notes: number; seconds: number } | { ok: false; error: string }

export const guitar = definePrimitive({
  name: "guitar",
  options: { label: "string", sampleBase: "string", defaultInstrument: "value", defaultTuning: "string" },
  state: (options: GuitarOptions): GuitarState => {
    const tuning = options.defaultTuning ?? "standard"
    const base = {
      label: options.label ?? "Guitar",
      status: "silent" as GuitarStatus,
      instrument: options.defaultInstrument ?? "acoustic-steel",
      tuning,
      tuningNotes: resolveTuning(tuning),
      detune: [0, 0, 0, 0, 0, 0],
      capo: 0,
      tempo: 96,
      swing: 0,
      tone: { ...DEFAULT_TONE },
      now: { title: "", chord: "", section: "", bar: 0, bars: 0 },
      held: [null, null, null, null, null, null] as (number | null)[],
      heard: null,
      tuningCheck: null,
    }
    return { ...base, value: describe(base) }
  },
  sync: (options) => ({ label: options.label ?? "Guitar" }),
  api: (context) => {
    const { store } = context
    const engine = new GuitarEngine(context.options().sampleBase)
    engine.setInstrument(store.get().instrument)
    const set = (patch: Partial<GuitarState>) => {
      const next = { ...store.get(), ...patch }
      store.set({ ...patch, value: describe(next) })
    }
    let run = 0
    const heldTimers = new Set<ReturnType<typeof setTimeout>>()

    engine.onNote((note: PlayedNote) => {
      const now = store.get().now
      /* A new chord moves the whole hand: show its shape at once, not string by string. */
      if (note.chord && note.shape && note.chord !== now.chord) {
        store.set({ held: [...note.shape], now: { ...now, chord: note.chord } })
        return
      }
      const held = [...store.get().held]
      held[6 - note.string] = note.fret
      const patch: Partial<GuitarState> = { held }
      if (!note.chord && now.chord) patch.now = { ...now, chord: "" }
      store.set(patch)
    })

    const needSound = async () => {
      if (engine.unlocked) return true
      const ok = await engine.unlock()
      if (ok) {
        engine.warm(store.get().tuningNotes)
        if (store.get().status === "silent") set({ status: "ready" })
      }
      return ok
    }
    const silentError = "The browser has not let the page make sound yet. Ask the person to click \"Turn on sound\" on the guitar once, then try again."

    /** Plays timed events and listens to them. Everything that makes sound goes through here. */
    const perform = async (events: GuitarEvent[], options: { tempo?: number; swing?: number; title?: string; bars?: { start: number; section: string }[] } = {}): Promise<PlayResult> => {
      if (!(await needSound())) return { ok: false, error: silentError }
      if (!events.length) return { ok: false, error: "Nothing to play." }
      engine.stop()
      const mine = ++run
      const state = store.get()
      const tempo = clamp(options.tempo ?? state.tempo, 20, 320)
      const swing = clamp(options.swing ?? state.swing, 0, 0.4)
      set({ status: "loading", now: { title: options.title ?? "", chord: "", section: options.bars?.[0]?.section ?? "", bar: 1, bars: options.bars?.length ?? 0 } })
      await engine.prepare(events, state.tuningNotes, state.capo)
      if (mine !== run) return { ok: false, error: "Stopped: something else started playing." }
      const startAt = engine.now + 0.15
      const end = engine.schedule(events, { tempo, swing, tuning: state.tuningNotes, capo: state.capo, detune: state.detune, startAt })
      set({ status: "playing" })
      for (const timer of heldTimers) clearTimeout(timer)
      heldTimers.clear()
      options.bars?.forEach((bar, index) => {
        const timer = setTimeout(() => {
          if (mine === run) set({ now: { ...store.get().now, section: bar.section, bar: index + 1 } })
        }, (startAt - engine.now + beatTime(bar.start, tempo, swing)) * 1000)
        heldTimers.add(timer)
      })
      const planned = plan(events, state.tuningNotes, state.capo, tempo, swing, startAt)
      const lastAttack = planned.length ? planned[planned.length - 1].at : startAt
      const frames = await engine.listen(Math.min(end, lastAttack + 2.5))
      if (mine !== run) return { ok: false, error: "Stopped before the end." }
      const heard = engine.report(frames, planned, startAt, engine.now)
      set({ status: "ready", heard, held: [null, null, null, null, null, null], now: { ...store.get().now, chord: "" } })
      return { ok: true, heard, notes: planned.length, seconds: heard.durationSeconds }
    }

    const fail = (error: unknown): PlayResult => ({ ok: false, error: error instanceof Error ? error.message : String(error) })

    const api = {
      /* ----- Sound on ----- */

      /** Lets the page make sound. Browsers need one click from the person first. */
      async turnOnSound() {
        const ok = await needSound()
        return ok ? { ok: true } : { ok: false, error: silentError }
      },

      /* ----- Setup ----- */

      /** "acoustic-steel", "acoustic-nylon", "electric-clean", "electric-jazz", "electric-crunch" or "electric-lead". */
      setInstrument(instrument: string) {
        if (!(instrument in INSTRUMENTS)) throw new Error(`Unknown guitar "${instrument}". Use one of ${Object.keys(INSTRUMENTS).join(", ")}.`)
        engine.setInstrument(instrument as Instrument)
        const crunch = instrument === "electric-crunch" ? 0.15 : instrument === "electric-lead" ? 0.25 : 0
        engine.setTone({ drive: crunch })
        set({ instrument: instrument as Instrument, tone: { ...store.get().tone, drive: crunch } })
        if (engine.unlocked) engine.warm(store.get().tuningNotes)
        return { instrument }
      },
      /** A named tuning (standard, drop-d, half-step-down, full-step-down, drop-c, open-g, open-d, open-e, open-c, dadgad) or six notes low to high, like "D2 A2 D3 G3 B3 E4". */
      setTuning(tuning: string | string[]) {
        const notes = resolveTuning(tuning)
        const name = typeof tuning === "string" && tuning in TUNINGS ? tuning : "custom"
        set({ tuning: name, tuningNotes: notes, detune: [0, 0, 0, 0, 0, 0], tuningCheck: null })
        if (engine.unlocked) engine.warm(notes)
        return { tuning: name, strings: notes.map(noteName).join(" ") }
      },
      /** Tunes one string (1 = high E, 6 = low E) to a note like "D2", or by cents with a number. */
      tuneString(string: number, target: string | number) {
        const s = clamp(Math.round(num(string, "string")), 1, 6)
        const index = 6 - s
        if (typeof target === "string" && /[A-Ga-g]/.test(target)) {
          const notes = [...store.get().tuningNotes]
          notes[index] = midiOf(target)
          const detune = [...store.get().detune]
          detune[index] = 0
          set({ tuningNotes: notes, tuning: "custom", detune })
          return { string: s, note: target }
        }
        const detune = [...store.get().detune]
        detune[index] = clamp(detune[index] + num(target, "cents"), -200, 200)
        set({ detune })
        return { string: s, centsOff: detune[index] }
      },
      /** Pulls every string back to perfect pitch, like a clip-on tuner. */
      tuneUp() {
        set({ detune: [0, 0, 0, 0, 0, 0] })
        return { detuneCents: [0, 0, 0, 0, 0, 0] }
      },
      /** Knocks strings out of tune by up to `cents`, the way a guitar drifts. Good for practising tuning by ear. */
      drift(cents = 25) {
        const amount = clamp(num(cents, "cents"), 0, 100)
        const detune = store.get().detune.map(() => Math.round((Math.random() * 2 - 1) * amount))
        set({ detune })
        return { detuneCents: "hidden: use checkTuning to hear it" }
      },
      /** Clamps a capo at a fret, 0 to take it off. Chords, frets and tabs are then read from the capo, the way chord sheets write them: with capo 2, "G" is the G shape and sounds A. */
      setCapo(fret: number) {
        const capo = clamp(Math.round(num(fret, "fret")), 0, 12)
        set({ capo })
        return { capo }
      },
      /** Beats per minute, 20 to 320. */
      setTempo(bpm: number) {
        const tempo = clamp(Math.round(num(bpm, "bpm")), 20, 320)
        set({ tempo })
        return { tempo }
      },
      /** 0 straight, up to 0.4 for a heavy shuffle. */
      setSwing(amount: number) {
        const swing = clamp(num(amount, "swing"), 0, 0.4)
        set({ swing })
        return { swing }
      },
      /** 0 to 1. */
      setVolume(volume: number) {
        const v = clamp(num(volume, "volume"), 0, 1)
        engine.setTone({ volume: v })
        set({ tone: { ...store.get().tone, volume: v } })
        return { volume: v }
      },
      /** EQ, -1 to 1 each: { bass, mid, treble }. */
      setTone(tone: { bass?: number; mid?: number; treble?: number }) {
        const patch: Partial<ToneSettings> = {}
        for (const key of ["bass", "mid", "treble"] as const) if (tone?.[key] !== undefined) patch[key] = clamp(num(tone[key], key), -1, 1)
        engine.setTone(patch)
        set({ tone: { ...store.get().tone, ...patch } })
        return patch
      },
      /** Effects, 0 to 1 each: { drive, chorus, delay, reverb }, and delayTime in seconds. */
      setEffects(effects: { drive?: number; chorus?: number; delay?: number; delayTime?: number; reverb?: number }) {
        const patch: Partial<ToneSettings> = {}
        for (const key of ["drive", "chorus", "delay", "reverb"] as const) if (effects?.[key] !== undefined) patch[key] = clamp(num(effects[key], key), 0, 1)
        if (effects?.delayTime !== undefined) patch.delayTime = clamp(num(effects.delayTime, "delayTime"), 0.05, 1.5)
        engine.setTone(patch)
        set({ tone: { ...store.get().tone, ...patch } })
        return patch
      },
      /** How the hand plays: strumSpeed (ms between strings, 4-60), humanize (0-1), noise (pick and fret noise, 0-1). */
      setFeel(feel: { strumSpeed?: number; humanize?: number; noise?: number }) {
        const patch: Partial<ToneSettings> = {}
        if (feel?.strumSpeed !== undefined) patch.strumSpeed = clamp(num(feel.strumSpeed, "strumSpeed"), 4, 60)
        if (feel?.humanize !== undefined) patch.humanize = clamp(num(feel.humanize, "humanize"), 0, 1)
        if (feel?.noise !== undefined) patch.noise = clamp(num(feel.noise, "noise"), 0, 1)
        engine.setTone(patch)
        set({ tone: { ...store.get().tone, ...patch } })
        return patch
      },

      /* ----- Playing ----- */

      /** One note: string 1 (high E) to 6 (low E), a fret, and a technique: pick, hammer, pull, slide (with `to`), bend (with `bend` semitones), release, vibrato, palm-mute, harmonic, dead, let-ring. */
      async pluck(string: number, fret: number, technique: Technique = "pick", extra: { bend?: number; to?: number; beats?: number; velocity?: number } = {}) {
        try {
          const event: NoteEvent = {
            kind: "note", at: 0, string: clamp(Math.round(num(string, "string")), 1, 6), fret: clamp(Math.round(num(fret, "fret")), 0, 24),
            duration: extra.beats ?? 2, technique, bend: extra.bend, to: extra.to, velocity: extra.velocity,
          }
          return await perform([event])
        } catch (error) { return fail(error) }
      },
      /** Strums a chord name ("Am", "F#m7", "D/F#") or frets low to high ("x32010"), "down" or "up". */
      async strum(chord: string, direction: "down" | "up" = "down", extra: { velocity?: number; palmMute?: boolean } = {}) {
        try {
          const state = store.get()
          const frets = /^[\dxX\s,-]+$/.test(chord.trim()) ? parseFrets(chord) : voiceChord(chord, state.tuningNotes)
          return await perform([{ kind: "strum", at: 0, frets, chord, direction, duration: 4, velocity: extra.velocity ?? 0.8, technique: extra.palmMute ? "palm-mute" : "let-ring" }])
        } catch (error) { return fail(error) }
      },
      /** How a chord shape is fingered in the current tuning, low E first, frets counted from the capo, and the notes it sounds. Plays nothing. */
      chordShape(chord: string) {
        const state = store.get()
        const frets = voiceChord(chord, state.tuningNotes)
        return { chord, capo: state.capo, frets: frets.map(f => (f === null ? "x" : String(f))).join("-"), sounds: voicingNotes(frets.map(f => (f === null ? null : f + state.capo)), state.tuningNotes).map(n => (n === null ? "x" : noteName(n))).join(" ") }
      },
      /** Plays a list of chords, one per bar, with a strum pattern (D, U, X, P, - over eighth notes). */
      async playChords(chords: string[], pattern = "D-DU-UDU", extra: { tempo?: number; repeat?: number } = {}) {
        try {
          const state = store.get()
          const bars = Array.from({ length: Math.max(1, extra.repeat ?? 1) }).flatMap(() => chords.map(chord => ({ chords: [chord], pattern })))
          const song = compileSong({ bars }, state.tuningNotes)
          return await perform(song.events, { tempo: extra.tempo, title: chords.join(" "), bars: song.bars })
        } catch (error) { return fail(error) }
      },
      /** Plays ASCII tab (six lines, high e on top) found online or written out. Each dash column is one step; `stepsPerBeat` sets how many make a beat (default 4). */
      async playTab(tab: string, extra: { tempo?: number; stepsPerBeat?: number; title?: string } = {}) {
        try {
          const parsed = parseTab(tab)
          const per = clamp(extra.stepsPerBeat ?? 4, 1, 16)
          const events = parsed.events.map(e => ({ ...e, at: e.at / per, duration: e.duration / per }))
          return await perform(events, { tempo: extra.tempo, title: extra.title ?? "Tab" })
        } catch (error) { return fail(error) }
      },
      /** Plays single notes timed in beats: [{ beat, string, fret, beats?, technique?, bend?, to?, velocity? }]. */
      async playNotes(notes: { beat: number; string: number; fret: number; beats?: number; technique?: Technique; bend?: number; to?: number; velocity?: number }[], extra: { tempo?: number; title?: string } = {}) {
        try {
          const events: NoteEvent[] = notes.map(n => ({
            kind: "note", at: num(n.beat, "beat"), string: clamp(Math.round(num(n.string, "string")), 1, 6), fret: clamp(Math.round(num(n.fret, "fret")), 0, 24),
            duration: n.beats ?? 1, technique: n.technique, bend: n.bend, to: n.to, velocity: n.velocity,
          }))
          return await perform(events, { tempo: extra.tempo, title: extra.title ?? "" })
        } catch (error) { return fail(error) }
      },
      /** Plays a whole song: { title, tempo, beatsPerBar, swing, sections: [{ name, repeat, bars: [{ chords, pattern, notes, tab, fingerpick }] }], form }. Resolves with what was heard. */
      async playSong(song: Song) {
        try {
          const state = store.get()
          const compiled = compileSong(song, state.tuningNotes)
          const result = await perform(compiled.events, { tempo: song.tempo, swing: song.swing, title: song.title ?? "Song", bars: compiled.bars })
          return compiled.warnings.length && result.ok ? { ...result, warnings: compiled.warnings } : result
        } catch (error) { return fail(error) }
      },
      /** Stops at once. */
      stop() {
        run++
        engine.stop()
        for (const timer of heldTimers) clearTimeout(timer)
        heldTimers.clear()
        set({ status: engine.unlocked ? "ready" : "silent", held: [null, null, null, null, null, null], now: { title: "", chord: "", section: "", bar: 0, bars: 0 } })
        return { stopped: true }
      },

      /* ----- Ears ----- */

      /** Plays each open string alone and says how far off it sounds, in cents. */
      async checkTuning() {
        if (!(await needSound())) return { ok: false, error: silentError }
        run++
        set({ status: "listening" })
        const state = store.get()
        const readings = await engine.checkTuning(state.tuningNotes, state.detune)
        set({ status: "ready", tuningCheck: readings })
        const off = readings.filter(r => r.centsOff !== null && Math.abs(r.centsOff) > 4)
        return {
          ok: true,
          summary: off.length ? `${off.length} string${off.length === 1 ? " is" : "s are"} out: ${off.map(r => `string ${r.string} (${r.target}) ${r.centsOff! > 0 ? "+" : ""}${r.centsOff} cents`).join(", ")}. Use tuneString with the opposite cents.` : "All six strings are in tune (within 4 cents).",
          readings,
        }
      },
      /** What the guitar heard the last time it played. */
      lastHeard() {
        return store.get().heard ?? { summary: "Nothing played yet." }
      },
      /** Everything about the guitar right now. */
      settings() {
        const s = store.get()
        return { ...describe(s), swing: s.swing, tone: s.tone, instruments: Object.keys(INSTRUMENTS), tunings: Object.keys(TUNINGS) }
      },

      /** For the view: every note as it sounds. Not for agents. */
      onNote(listener: (note: PlayedNote) => void) {
        return engine.onNote(listener)
      },
    }
    context.onDestroy(() => { run++; engine.stop(); for (const t of heldTimers) clearTimeout(t); void engine.context?.close() })
    return api
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        role: "group",
        "aria-label": state.label,
        "aria-roledescription": "guitar",
        "data-status": state.status,
        "data-instrument": state.instrument,
      }),
    }),
    status: slot({
      attrs: () => ({ role: "status", "aria-live": "polite" }),
    }),
  }),
  agent: {
    actions: [
      "turnOnSound", "setInstrument", "setTuning", "tuneString", "tuneUp", "drift", "setCapo", "setTempo", "setSwing", "setVolume",
      "setTone", "setEffects", "setFeel", "pluck", "strum", "chordShape", "playChords", "playTab", "playNotes", "playSong", "stop",
      "checkTuning", "lastHeard", "settings",
    ],
  },
})

/* What should be heard, and when, on the audio clock: one moment per strum or note. */
function plan(events: GuitarEvent[], tuning: number[], capo: number, tempo: number, swing: number, startAt: number) {
  return events
    .filter(event => !(event.technique === "dead"))
    .map(event => {
      const at = startAt + beatTime(event.at, tempo, swing)
      if (event.kind === "strum") {
        const frets: Voicing = event.frets.map((f, i) => {
          if (f === null) return null
          const s = 6 - i
          if (event.strings && (s > event.strings[0] || s < event.strings[1])) return null
          return f + capo
        })
        const midis = voicingNotes(frets, tuning).filter((n): n is number => n !== null)
        return { at, midis, label: event.chord ?? midis.map(noteName).join(" ") }
      }
      /* A bend is heard once it has landed, not while it rises. */
      const lands = event.technique === "bend" ? 0.04 + Math.min(0.18, event.duration * (60 / tempo) * 0.35) + 0.03 : 0
      const open = tuning[6 - event.string] + capo
      const midi = open + event.fret + (event.technique === "bend" ? event.bend ?? 2 : 0)
      return { midis: [event.technique === "harmonic" ? open + (({ 12: 12, 7: 19, 19: 19, 5: 24, 24: 24 } as Record<number, number>)[event.fret] ?? 12) : midi], label: `${noteName(midi)} (string ${event.string}, fret ${event.fret}${event.technique && event.technique !== "pick" ? `, ${event.technique}` : ""})`, at: at + lands, attack: at, ringing: event.technique === "let-ring" }
    })
}

export { INSTRUMENTS, TUNINGS }
export type { Instrument, HeardReport, PlayedNote, Song }
