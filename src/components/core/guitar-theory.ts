/* Guitar music theory: notes, tunings, chord voicings, ASCII tab and the song format an agent
   writes. Pure functions, no DOM and no audio, so the MCP server can validate a song before it
   reaches the page. Strings are numbered like guitarists do: 1 is the high E, 6 the low E. */

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const
const FLATS: Record<string, number> = { Cb: 11, Db: 1, Eb: 3, Fb: 4, Gb: 6, Ab: 8, Bb: 10 }

/** Pitch class (0-11) of a name like "C#", "Bb" or "E". */
export function pitchClass(name: string): number {
  const clean = name.trim().replace("♯", "#").replace("♭", "b")
  const letter = clean[0]?.toUpperCase() ?? ""
  const rest = clean.slice(1)
  const key = letter + (rest.startsWith("#") ? "#" : rest.startsWith("b") ? "b" : "")
  if (key in FLATS) return FLATS[key]
  const index = NOTE_NAMES.indexOf(key as (typeof NOTE_NAMES)[number])
  if (index < 0) throw new Error(`"${name}" is not a note name`)
  return index
}

/** MIDI number of a name like "E2" or "Bb3". */
export function midiOf(name: string): number {
  const match = /^([A-Ga-g])([#b♯♭]?)(-?\d)$/.exec(name.trim())
  if (!match) throw new Error(`"${name}" is not a note with an octave, like E2`)
  return pitchClass(match[1] + match[2]) + (Number(match[3]) + 1) * 12
}

export function noteName(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
}

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440)

/* Low string first, the way tunings are written. */
export const TUNINGS: Record<string, { label: string; notes: string[] }> = {
  "standard": { label: "Standard", notes: ["E2", "A2", "D3", "G3", "B3", "E4"] },
  "drop-d": { label: "Drop D", notes: ["D2", "A2", "D3", "G3", "B3", "E4"] },
  "half-step-down": { label: "Half step down", notes: ["D#2", "G#2", "C#3", "F#3", "A#3", "D#4"] },
  "full-step-down": { label: "Full step down", notes: ["D2", "G2", "C3", "F3", "A3", "D4"] },
  "drop-c": { label: "Drop C", notes: ["C2", "G2", "C3", "F3", "A3", "D4"] },
  "open-g": { label: "Open G", notes: ["D2", "G2", "D3", "G3", "B3", "D4"] },
  "open-d": { label: "Open D", notes: ["D2", "A2", "D3", "F#3", "A3", "D4"] },
  "open-e": { label: "Open E", notes: ["E2", "B2", "E3", "G#3", "B3", "E4"] },
  "open-c": { label: "Open C", notes: ["C2", "G2", "C3", "G3", "C4", "E4"] },
  "dadgad": { label: "DADGAD", notes: ["D2", "A2", "D3", "G3", "A3", "D4"] },
}

export type TuningName = keyof typeof TUNINGS

/** A tuning name, or six notes low to high, as MIDI numbers low to high. */
export function resolveTuning(tuning: string | string[] | number[]): number[] {
  if (Array.isArray(tuning)) {
    if (tuning.length !== 6) throw new Error("A tuning needs six notes, low string first")
    return tuning.map(note => (typeof note === "number" ? note : midiOf(note)))
  }
  const named = TUNINGS[tuning]
  if (named) return named.notes.map(midiOf)
  const spaced = tuning.trim().split(/[\s,]+/)
  if (spaced.length === 6) return resolveTuning(spaced)
  throw new Error(`Unknown tuning "${tuning}". Use one of ${Object.keys(TUNINGS).join(", ")} or six notes like "D2 A2 D3 G3 B3 E4".`)
}

/* ---------- Chords ---------- */

const QUALITIES: [RegExp, number[]][] = [
  [/^(maj13|M13)$/, [0, 4, 7, 11, 2, 9]],
  [/^(maj9|M9)$/, [0, 4, 7, 11, 2]],
  [/^(maj7|M7|Δ7?)$/, [0, 4, 7, 11]],
  [/^(m7b5|ø7?|min7b5)$/, [0, 3, 6, 10]],
  [/^(dim7|°7)$/, [0, 3, 6, 9]],
  [/^(dim|°)$/, [0, 3, 6]],
  [/^(aug|\+)$/, [0, 4, 8]],
  [/^(m\(?maj7\)?|mM7)$/, [0, 3, 7, 11]],
  [/^(m13|min13)$/, [0, 3, 7, 10, 2, 9]],
  [/^(m11|min11)$/, [0, 3, 7, 10, 2, 5]],
  [/^(m9|min9)$/, [0, 3, 7, 10, 2]],
  [/^(m7|min7|-7)$/, [0, 3, 7, 10]],
  [/^(m6|min6)$/, [0, 3, 7, 9]],
  [/^(madd9|m\(add9\))$/, [0, 3, 7, 2]],
  [/^(m|min|-)$/, [0, 3, 7]],
  [/^13$/, [0, 4, 7, 10, 2, 9]],
  [/^11$/, [0, 4, 7, 10, 2, 5]],
  [/^9$/, [0, 4, 7, 10, 2]],
  [/^7sus4$/, [0, 5, 7, 10]],
  [/^7$/, [0, 4, 7, 10]],
  [/^6\/9$/, [0, 4, 7, 9, 2]],
  [/^6$/, [0, 4, 7, 9]],
  [/^(add9|add2|\(add9\))$/, [0, 4, 7, 2]],
  [/^sus2$/, [0, 2, 7]],
  [/^(sus4|sus)$/, [0, 5, 7]],
  [/^5$/, [0, 7]],
  [/^(maj|M)?$/, [0, 4, 7]],
]

export type ChordSpec = { root: number; bass: number; tones: number[]; name: string }

/** Reads "Am", "F#m7", "Bbmaj7", "D/F#", "Csus4", "G5". */
export function parseChord(name: string): ChordSpec {
  const match = /^([A-Ga-g][#b♯♭]?)([^/]*)(?:\/([A-Ga-g][#b♯♭]?))?$/.exec(name.trim())
  if (!match) throw new Error(`"${name}" is not a chord name, like Am, F#m7 or D/F#`)
  const root = pitchClass(match[1])
  const quality = match[2].trim()
  const entry = QUALITIES.find(([pattern]) => pattern.test(quality))
  if (!entry) throw new Error(`Unknown chord quality "${quality}" in "${name}"`)
  const tones = entry[1].map(step => (root + step) % 12)
  const bass = match[3] ? pitchClass(match[3]) : root
  return { root, bass, tones, name: name.trim() }
}

/** Frets for strings 6 to 1 (low to high), null when a string is muted. */
export type Voicing = (number | null)[]

/** Reads "x32010", "x-3-2-0-1-0" or "10-12-12-11-10-10". Low string first. */
export function parseFrets(text: string): Voicing {
  const clean = text.trim()
  const parts = /[-\s,]/.test(clean) ? clean.split(/[-\s,]+/) : clean.split("")
  if (parts.length !== 6) throw new Error(`"${text}" needs six frets, low string first, like x32010`)
  return parts.map(part => (/^[xX]$/.test(part) ? null : Number(part))).map(fret => {
    if (fret !== null && (!Number.isInteger(fret) || fret < 0 || fret > 24)) throw new Error(`"${text}" has a fret outside 0-24`)
    return fret
  })
}

/* Open shapes a guitarist reaches for first, in standard tuning without capo. */
const OPEN_SHAPES: Record<string, string> = {
  C: "x32010", D: "xx0232", E: "022100", G: "320003", A: "x02220", F: "133211", B: "x24442",
  Am: "x02210", Dm: "xx0231", Em: "022000", Bm: "x24432", Fm: "133111", Cm: "x35543", Gm: "355333",
  "F#m": "244222", "C#m": "x46654", "G#m": "466444", "Bbm": "x13321",
  C7: "x32310", D7: "xx0212", E7: "020100", G7: "320001", A7: "x02020", B7: "x21202",
  Am7: "x02010", Dm7: "xx0211", Em7: "022030", Cmaj7: "x32000", Fmaj7: "xx3210", Gmaj7: "320002", Dmaj7: "xx0222", Amaj7: "x02120",
  Dsus2: "xx0230", Dsus4: "xx0233", Asus2: "x02200", Asus4: "x02230", Esus4: "022200", Cadd9: "x32030", "D/F#": "200232", "G/B": "x20003",
  "C/G": "332010", Bb: "x13331", Eb: "x68886", "F#": "244322", "C#": "x46664", "Ab": "466544",
}

/** The voicing a guitarist would play: an open shape when there is one, else the most playable fit. */
export function voiceChord(name: string, tuning: number[]): Voicing {
  const spec = parseChord(name)
  const standard = tuning.join() === resolveTuning("standard").join()
  if (standard) {
    const key = Object.keys(OPEN_SHAPES).find(shape => {
      try {
        const other = parseChord(shape)
        return other.root === spec.root && other.bass === spec.bass && other.tones.join() === spec.tones.join()
      } catch { return false }
    })
    if (key) return parseFrets(OPEN_SHAPES[key])
  }
  return searchVoicing(spec, tuning, 0)
}

/* Tries every hand position up the neck and scores the shapes: all chord tones, the bass on the
   lowest sounding string, few muted strings inside, a span a hand can reach, low on the neck. */
function searchVoicing(spec: ChordSpec, tuning: number[], capo: number): Voicing {
  let best: { score: number; frets: Voicing } | null = null
  for (let low = capo; low <= capo + 12; low++) {
    const options = tuning.map(open => {
      const list: (number | null)[] = [null]
      for (let fret = low; fret <= low + 3; fret++) if (spec.tones.includes((open + fret) % 12)) list.push(fret)
      if (low > capo && spec.tones.includes((open + capo) % 12)) list.push(capo)
      return list
    })
    const walk = (index: number, frets: Voicing) => {
      if (index === 6) {
        const score = scoreVoicing(frets, spec, tuning, capo)
        if (score > -Infinity && (!best || score > best.score)) best = { score, frets: [...frets] }
        return
      }
      for (const option of options[index]) walk(index + 1, [...frets, option])
    }
    walk(0, [])
  }
  if (!best) throw new Error(`No playable shape for ${spec.name} in this tuning`)
  return (best as { frets: Voicing }).frets
}

function scoreVoicing(frets: Voicing, spec: ChordSpec, tuning: number[], capo: number): number {
  const sounding = frets.map((fret, i) => (fret === null ? null : tuning[i] + fret))
  const first = sounding.findIndex(note => note !== null)
  if (first < 0) return -Infinity
  const count = sounding.filter(note => note !== null).length
  if (count < Math.min(3, spec.tones.length)) return -Infinity
  if (sounding[first]! % 12 !== spec.bass) return -Infinity
  const present = new Set(sounding.filter((n): n is number => n !== null).map(n => n % 12))
  const missing = spec.tones.filter(tone => !present.has(tone)).length
  const fretted = frets.filter((f): f is number => f !== null && f > capo)
  const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0
  if (span > 3) return -Infinity
  const fingers = new Set(fretted).size + Math.max(0, fretted.length - 4)
  let innerMutes = 0
  for (let i = first; i < 6; i++) if (frets[i] === null) innerMutes++
  const position = fretted.length ? Math.min(...fretted) - capo : 0
  return count * 3 - missing * 6 - innerMutes * 5 - span - position * 0.8 - (fingers > 4 ? 6 : 0) - first * 0.5
}

/** Notes (MIDI, low to high) of a voicing in a tuning. */
export function voicingNotes(frets: Voicing, tuning: number[]): (number | null)[] {
  return frets.map((fret, i) => (fret === null ? null : tuning[i] + fret))
}

/* ---------- Techniques and events ---------- */

export type Technique =
  | "pick" | "hammer" | "pull" | "slide" | "bend" | "release" | "vibrato" | "palm-mute" | "harmonic" | "dead" | "tap" | "let-ring"

/** One note on one string, timed in beats from the start of the song. */
export type NoteEvent = {
  kind: "note"
  /** Beats from the start. */
  at: number
  /** Guitar string, 1 (high E) to 6 (low E). */
  string: number
  fret: number
  /** Length in beats. */
  duration: number
  technique?: Technique
  /** Semitones for a bend (1 = half, 2 = whole). */
  bend?: number
  /** Fret a slide ends on. */
  to?: number
  /** 0-1 loudness. */
  velocity?: number
  /** The chord this note belongs to, when it is picked from one. */
  chord?: string
  shape?: Voicing
}

/** A strum across a voicing. */
export type StrumEvent = {
  kind: "strum"
  at: number
  frets: Voicing
  chord?: string
  direction: "down" | "up"
  duration: number
  velocity?: number
  /** Only strings this low and high are hit (6 = low E, 1 = high E). */
  strings?: [number, number]
  technique?: "palm-mute" | "dead" | "let-ring"
}

export type GuitarEvent = NoteEvent | StrumEvent

/* ---------- Song format ---------- */

/** One bar of a song. Use `chords` with a strum `pattern`, or `notes`, or a `tab` block, or several together. */
export type SongBar = {
  /** Chords in this bar: names spread evenly, or { chord, beats }. */
  chords?: (string | { chord: string; beats?: number; frets?: string })[]
  /** Strum pattern over eighth notes: D down, U up, X muted chuck, - rest, d/u soft, P palm-muted down. Default "D-DU-UDU". */
  pattern?: string
  /** Single notes, beats counted from the start of the bar. */
  notes?: { beat: number; string: number; fret: number; beats?: number; technique?: Technique; bend?: number; to?: number; velocity?: number }[]
  /** Six-line ASCII tab for this bar (high e first), spread over the bar. */
  tab?: string
  /** Picking pattern over the chord instead of strumming: string numbers by eighth note, like "6 3 2 1 2 3" or "p i m a". */
  fingerpick?: string
}

export type SongSection = { name?: string; repeat?: number; bars: SongBar[] }

export type Song = {
  title?: string
  /** Beats per minute. */
  tempo?: number
  /** Beats per bar. */
  beatsPerBar?: number
  /** 0 straight, up to 0.33 for a heavy shuffle. */
  swing?: number
  sections?: SongSection[]
  /** A shortcut for one unnamed section. */
  bars?: SongBar[]
  /** Section names to play in order, like ["intro", "verse", "chorus", "verse", "chorus"]. */
  form?: string[]
}

export type CompiledSong = { events: GuitarEvent[]; beats: number; bars: { start: number; section: string }[]; warnings: string[] }

const PICK_FINGERS: Record<string, "bass" | number> = { p: "bass", i: 3, m: 2, a: 1 }

/** Turns a song into timed events, checking every chord and fret on the way. */
/** Frets in the result count from the capo, like the chord sheets and tabs they come from. */
export function compileSong(song: Song, tuning: number[]): CompiledSong {
  const beatsPerBar = song.beatsPerBar ?? 4
  const sections: SongSection[] = song.sections?.length ? song.sections : [{ name: "song", bars: song.bars ?? [] }]
  if (!sections.some(section => section.bars?.length)) throw new Error("The song has no bars. Give `bars` or `sections[].bars`.")
  const order: SongSection[] = song.form?.length
    ? song.form.map(name => {
        const found = sections.find(section => section.name?.toLowerCase() === name.toLowerCase())
        if (!found) throw new Error(`form names "${name}", but no section has that name`)
        return found
      })
    : sections
  const events: GuitarEvent[] = []
  const bars: CompiledSong["bars"] = []
  const warnings: string[] = []
  let cursor = 0
  for (const section of order) {
    for (let pass = 0; pass < Math.max(1, section.repeat ?? 1); pass++) {
      for (const bar of section.bars) {
        bars.push({ start: cursor, section: section.name ?? "" })
        compileBar(bar, cursor, beatsPerBar, tuning, events, warnings)
        cursor += beatsPerBar
      }
    }
  }
  events.sort((a, b) => a.at - b.at)
  return { events, beats: cursor, bars, warnings }
}

function chordSlots(bar: SongBar, beatsPerBar: number, tuning: number[]) {
  const list = bar.chords ?? []
  const even = beatsPerBar / Math.max(1, list.length)
  let at = 0
  return list.map(entry => {
    const chord = typeof entry === "string" ? entry : entry.chord
    const beats = typeof entry === "string" ? even : entry.beats ?? even
    const frets = typeof entry !== "string" && entry.frets ? parseFrets(entry.frets) : voiceChord(chord, tuning)
    const slot = { chord, frets, start: at, end: at + beats }
    at += beats
    return slot
  })
}

function compileBar(bar: SongBar, start: number, beatsPerBar: number, tuning: number[], out: GuitarEvent[], warnings: string[]) {
  const slots = chordSlots(bar, beatsPerBar, tuning)
  const at = (beat: number) => slots.find(slot => beat >= slot.start - 1e-6 && beat < slot.end - 1e-6) ?? slots[slots.length - 1]
  if (slots.length && bar.fingerpick) {
    const steps = bar.fingerpick.trim().split(/\s+/)
    const step = 0.5
    for (let t = 0, i = 0; t < beatsPerBar - 1e-6; t += step, i++) {
      const slot = at(t)
      const token = steps[i % steps.length]
      let string: number
      const finger = PICK_FINGERS[token.toLowerCase()]
      if (finger === "bass") string = 6 - slot.frets.findIndex(f => f !== null)
      else if (typeof finger === "number") string = finger
      else string = Number(token)
      if (!(string >= 1 && string <= 6)) { warnings.push(`fingerpick step "${token}" is not a string`); continue }
      const fret = slot.frets[6 - string]
      if (fret === null) continue
      out.push({ kind: "note", at: start + t, string, fret, duration: step * 3, technique: "let-ring", velocity: finger === "bass" ? 0.8 : 0.65, chord: slot.chord, shape: slot.frets })
    }
  } else if (slots.length) {
    const pattern = (bar.pattern ?? "D-DU-UDU").replace(/\s+/g, "")
    const step = beatsPerBar / pattern.length
    for (let i = 0; i < pattern.length; i++) {
      const symbol = pattern[i]
      if (symbol === "-" || symbol === ".") continue
      const t = i * step
      const slot = at(t)
      const lower = symbol === symbol.toLowerCase()
      const direction = /[uU]/.test(symbol) ? "up" : "down"
      const technique = /[xX]/.test(symbol) ? "dead" : /[pP]/.test(symbol) ? "palm-mute" : undefined
      if (!/[dDuUxXpP]/.test(symbol)) { warnings.push(`pattern symbol "${symbol}" is not D, U, X, P or -`); continue }
      out.push({
        kind: "strum", at: start + t, frets: slot.frets, chord: slot.chord, direction, duration: step,
        velocity: technique === "dead" ? 0.7 : lower ? 0.45 : direction === "down" ? 0.85 : 0.6,
        technique, strings: direction === "up" ? [4, 1] : undefined,
      })
    }
  }
  for (const note of bar.notes ?? []) {
    if (!(note.string >= 1 && note.string <= 6)) throw new Error(`A note uses string ${note.string}; strings are 1 (high E) to 6 (low E)`)
    out.push({
      kind: "note", at: start + note.beat, string: note.string, fret: note.fret, duration: note.beats ?? 1,
      technique: note.technique, bend: note.bend, to: note.to, velocity: note.velocity,
    })
  }
  if (bar.tab) {
    const parsed = parseTab(bar.tab)
    const scale = beatsPerBar / Math.max(1, parsed.steps)
    for (const event of parsed.events) out.push({ ...event, at: start + event.at * scale, duration: event.duration * scale })
  }
}

/* ---------- ASCII tab ---------- */

/** Reads six-line ASCII tab (high e on top), as found online. Columns are time steps; returns events in steps. */
export function parseTab(text: string): { events: NoteEvent[]; steps: number } {
  const lines = text.split(/\r?\n/).map(line => line.trimEnd()).filter(line => /\|/.test(line) || /^[a-gA-G][#b]?\s*[|:-]/.test(line))
  const groups: string[][] = []
  for (let i = 0; i + 5 < lines.length; ) {
    groups.push(lines.slice(i, i + 6))
    i += 6
  }
  if (!groups.length) throw new Error("No tab found. Give six lines like e|---0---| with the high e on top.")
  const events: NoteEvent[] = []
  let offset = 0
  for (const group of groups) {
    const bodies = group.map(line => line.replace(/^\s*[a-gA-G][#b]?\s*/, "").replace(/^[|:]/, ""))
    const width = Math.max(...bodies.map(body => body.length))
    let steps = 0
    const columnStep: number[] = []
    for (let c = 0; c < width; c++) {
      columnStep.push(steps)
      const allBar = bodies.every(body => body[c] === "|" || body[c] === undefined)
      if (!allBar) steps++
    }
    bodies.forEach((body, row) => {
      const string = row + 1
      let c = 0
      let last: NoteEvent | null = null
      while (c < body.length) {
        const ch = body[c]
        if (/\d/.test(ch)) {
          let digits = ch
          if (/\d/.test(body[c + 1] ?? "") && Number(ch + body[c + 1]) <= 24) digits += body[++c]
          const fret = Number(digits)
          const before = body[c - digits.length] ?? ""
          let technique: Technique | undefined
          if (/h/i.test(before)) technique = "hammer"
          else if (/p/i.test(before)) technique = "pull"
          else if (/[/\\s]/.test(before) && last) { last.technique = "slide"; last.to = fret; c++; continue }
          const event: NoteEvent = { kind: "note", at: offset + columnStep[c], string, fret, duration: 2, technique }
          const after = body[c + 1] ?? ""
          if (/b/i.test(after)) {
            event.technique = "bend"
            const target = /^b(\d{1,2})/i.exec(body.slice(c + 1))
            event.bend = target ? Math.max(1, Number(target[1]) - fret) : 2
            if (target) c += target[0].length
          } else if (after === "~") event.technique = "vibrato"
          if (last && last.at < event.at) last.duration = Math.max(0.5, event.at - last.at)
          events.push(event)
          last = event
        } else if (/[xX]/.test(ch)) {
          events.push({ kind: "note", at: offset + columnStep[c], string, fret: 0, duration: 0.5, technique: "dead" })
        } else if (ch === "<" ) {
          const harmonic = /^<(\d{1,2})>/.exec(body.slice(c))
          if (harmonic) {
            events.push({ kind: "note", at: offset + columnStep[c], string, fret: Number(harmonic[1]), duration: 4, technique: "harmonic" })
            c += harmonic[0].length
            continue
          }
        }
        c++
      }
    })
    offset += steps
  }
  return { events: events.sort((a, b) => a.at - b.at), steps: offset }
}

/** Seconds per beat, with swing applied to off-beat eighths. */
export function beatTime(beat: number, tempo: number, swing = 0): number {
  const whole = Math.floor(beat)
  const frac = beat - whole
  const swung = Math.abs(frac - 0.5) < 1e-6 ? 0.5 + swing * 0.5 : frac
  return (whole + swung) * (60 / tempo)
}
