/* The guitar's sound and its ears. Recorded notes (FluidR3, CC BY 3.0) per string, shaped the way
   a hand shapes them: a new note on a string stops the last one, strums roll across the strings,
   bends, slides and vibrato move the pitch, palm mutes damp it. One effects chain (tone, drive,
   chorus, delay, room) feeds an analyser that listens to what actually came out, so an agent gets
   back what was heard, not what was asked for. */

import {
  type GuitarEvent, type NoteEvent, type StrumEvent, beatTime, hzToMidi, midiToHz, noteName,
} from "@/components/core/guitar-theory"

export const INSTRUMENTS = {
  "acoustic-steel": { label: "Steel acoustic", folder: "acoustic_guitar_steel", muted: null, level: 1 },
  "acoustic-nylon": { label: "Nylon classical", folder: "acoustic_guitar_nylon", muted: null, level: 1.05 },
  "electric-clean": { label: "Electric clean", folder: "electric_guitar_clean", muted: "electric_guitar_muted", level: 0.95 },
  "electric-jazz": { label: "Electric jazz", folder: "electric_guitar_jazz", muted: "electric_guitar_muted", level: 1 },
  "electric-crunch": { label: "Electric crunch", folder: "overdriven_guitar", muted: "electric_guitar_muted", level: 0.7 },
  "electric-lead": { label: "Electric high gain", folder: "distortion_guitar", muted: "electric_guitar_muted", level: 0.62 },
} as const

export type Instrument = keyof typeof INSTRUMENTS

export type ToneSettings = {
  volume: number
  bass: number
  mid: number
  treble: number
  drive: number
  chorus: number
  delay: number
  delayTime: number
  reverb: number
  /** Milliseconds between strings in a strum. */
  strumSpeed: number
  /** 0 machine-tight to 1 loose. */
  humanize: number
  /** How loud fret squeaks and pick noise are, 0-1. */
  noise: number
}

export const DEFAULT_TONE: ToneSettings = {
  volume: 0.8, bass: 0, mid: 0, treble: 0, drive: 0, chorus: 0, delay: 0, delayTime: 0.32, reverb: 0.22,
  strumSpeed: 14, humanize: 0.35, noise: 0.35,
}

export type PlayedNote = { string: number; fret: number; midi: number; time: number; velocity: number; technique?: string; chord?: string; /** The whole chord shape, frets from the nut, low E first. */ shape?: (number | null)[] }

export type HeardReport = {
  /** One sentence an agent can act on. */
  summary: string
  durationSeconds: number
  peakDb: number
  clipping: boolean
  notesPlanned: number
  notesHeard: number
  /** Share of planned notes whose pitch was found in the sound, 0-1. */
  pitchAccuracy: number
  /** Mean distance between planned and heard attacks, in milliseconds. */
  timingErrorMs: number
  /** Brightness of the sound: the spectral centre in Hz. */
  brightnessHz: number
  /** Per chord or note, in order (the first 48): what was planned and what the ear picked out. */
  moments: { at: number; planned: string; heard: string; match: number }[]
}

export type TuningReading = { string: number; target: string; heardHz: number | null; centsOff: number | null }

type Voice = { source: AudioBufferSourceNode; gain: GainNode; start: number; extra: AudioNode[] }

const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
const sampleName = (midi: number) => `${FLAT_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`
const MIN_SAMPLE = 33 // A1
const MAX_SAMPLE = 102 // Gb7

/* Natural harmonics: the fret touched, and how far above the open string it sounds. */
const HARMONICS: Record<number, number> = { 12: 12, 7: 19, 19: 19, 5: 24, 24: 24, 4: 28, 9: 28, 16: 28, 3: 31 }

export class GuitarEngine {
  context: AudioContext | null = null
  private buffers = new Map<string, Promise<AudioBuffer | null>>()
  private ready = new Map<string, AudioBuffer>()
  private input!: GainNode
  private nodes!: {
    low: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode; body: BiquadFilterNode
    preDrive: GainNode; shaper: WaveShaperNode; driveWet: GainNode; driveDry: GainNode; postDrive: GainNode
    chorusDelay: DelayNode; chorusLfo: OscillatorNode; chorusDepth: GainNode; chorusWet: GainNode
    delay: DelayNode; delayFeedback: GainNode; delayWet: GainNode; delayTone: BiquadFilterNode
    reverb: ConvolverNode; reverbWet: GainNode
    compressor: DynamicsCompressorNode; master: GainNode; analyser: AnalyserNode
  }
  private voices: (Voice | null)[] = [null, null, null, null, null, null]
  private all = new Set<Voice>()
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private listeners = new Set<(note: PlayedNote) => void>()
  private generation = 0
  tone: ToneSettings = { ...DEFAULT_TONE }
  instrument: Instrument = "acoustic-steel"

  constructor(private sampleBase = "/labs/guitar/fluidr3") {}

  /** Whether the browser lets it make sound yet. A page needs one click before audio starts. */
  get unlocked() {
    return this.context?.state === "running"
  }

  /** Builds the audio graph; call from a click the first time. */
  async unlock(): Promise<boolean> {
    if (!this.context) this.build()
    if (this.context!.state !== "running") {
      try { await Promise.race([this.context!.resume(), new Promise(resolve => setTimeout(resolve, 400))]) } catch { /* stays suspended */ }
    }
    return this.unlocked
  }

  onNote(listener: (note: PlayedNote) => void) {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private build() {
    const ctx = new AudioContext({ latencyHint: "interactive" })
    this.context = ctx
    const gain = (value: number) => { const node = ctx.createGain(); node.gain.value = value; return node }
    const filter = (type: BiquadFilterType, frequency: number, q = 0.7) => {
      const node = ctx.createBiquadFilter(); node.type = type; node.frequency.value = frequency; node.Q.value = q; return node
    }
    this.input = gain(1)
    const body = filter("peaking", 110, 1.2)
    const low = filter("lowshelf", 180)
    const mid = filter("peaking", 900, 0.8)
    const high = filter("highshelf", 3200)
    const preDrive = gain(1)
    const shaper = ctx.createWaveShaper()
    shaper.oversample = "4x"
    const driveWet = gain(0)
    const driveDry = gain(1)
    const postDrive = gain(1)
    const cab = filter("lowpass", 6500, 0.5)
    const chorusDelay = ctx.createDelay(0.05)
    chorusDelay.delayTime.value = 0.018
    const chorusLfo = ctx.createOscillator()
    chorusLfo.frequency.value = 0.9
    const chorusDepth = gain(0.0035)
    const chorusWet = gain(0)
    const delay = ctx.createDelay(2)
    const delayFeedback = gain(0.32)
    const delayWet = gain(0)
    const delayTone = filter("lowpass", 3200)
    const reverb = ctx.createConvolver()
    reverb.buffer = this.room(ctx, 2.2)
    const reverbWet = gain(0)
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -16
    compressor.ratio.value = 3
    compressor.attack.value = 0.004
    compressor.release.value = 0.18
    const master = gain(0.8)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 8192
    analyser.smoothingTimeConstant = 0

    this.input.connect(body).connect(low).connect(mid).connect(high)
    high.connect(driveDry).connect(postDrive)
    high.connect(preDrive).connect(shaper).connect(cab).connect(driveWet).connect(postDrive)
    const mix = gain(1)
    postDrive.connect(mix)
    postDrive.connect(chorusDelay).connect(chorusWet).connect(mix)
    chorusLfo.connect(chorusDepth).connect(chorusDelay.delayTime)
    chorusLfo.start()
    mix.connect(delay)
    delay.connect(delayTone).connect(delayFeedback).connect(delay)
    delayTone.connect(delayWet)
    mix.connect(reverb).connect(reverbWet)
    const sum = gain(1)
    mix.connect(sum)
    delayWet.connect(sum)
    reverbWet.connect(sum)
    sum.connect(compressor).connect(master).connect(analyser).connect(ctx.destination)
    this.nodes = {
      low, mid, high, body, preDrive, shaper, driveWet, driveDry, postDrive, chorusDelay, chorusLfo, chorusDepth, chorusWet,
      delay, delayFeedback, delayWet, delayTone, reverb, reverbWet, compressor, master, analyser,
    }
    this.applyTone()
  }

  /* A small wooden room: decaying stereo noise with early reflections and a darker tail. */
  private room(ctx: AudioContext, seconds: number) {
    const length = Math.floor(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel)
      let last = 0
      for (let i = 0; i < length; i++) {
        const t = i / ctx.sampleRate
        const darken = 0.25 + 0.7 * Math.min(1, t / seconds)
        last = last + (1 - darken) * ((Math.random() * 2 - 1) - last)
        data[i] = last * Math.exp(-t * 3.2) * (t < 0.004 ? t / 0.004 : 1)
      }
      for (const [at, level] of [[0.011, 0.5], [0.019, 0.35], [0.027, 0.28], [0.041, 0.2]] as const) {
        const index = Math.floor((at + channel * 0.003) * ctx.sampleRate)
        if (index < length) data[index] += level
      }
    }
    return buffer
  }

  setTone(patch: Partial<ToneSettings>) {
    this.tone = { ...this.tone, ...patch }
    this.applyTone()
  }

  setInstrument(instrument: Instrument) {
    this.instrument = instrument
    this.applyTone()
  }

  private applyTone() {
    if (!this.context) return
    const { nodes, tone } = this
    const now = this.context.currentTime
    const set = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, 0.03)
    const acoustic = this.instrument.startsWith("acoustic")
    set(nodes.body.gain, acoustic ? 2.5 : 0.5)
    set(nodes.low.gain, tone.bass * 12)
    set(nodes.mid.gain, tone.mid * 10)
    set(nodes.high.gain, tone.treble * 12)
    const drive = Math.max(0, Math.min(1, tone.drive))
    nodes.shaper.curve = driveCurve(drive)
    set(nodes.preDrive.gain, 1 + drive * 18)
    set(nodes.driveWet.gain, drive > 0 ? 0.35 + (1 - drive) * 0.2 : 0)
    set(nodes.driveDry.gain, 1 - Math.min(0.95, drive * 1.4))
    set(nodes.chorusWet.gain, tone.chorus * 0.7)
    set(nodes.chorusDepth.gain, 0.0015 + tone.chorus * 0.004)
    set(nodes.delayWet.gain, tone.delay * 0.55)
    set(nodes.delay.delayTime, Math.max(0.05, Math.min(1.5, tone.delayTime)))
    set(nodes.delayFeedback.gain, 0.2 + tone.delay * 0.35)
    set(nodes.reverbWet.gain, tone.reverb * 0.9)
    set(nodes.master.gain, Math.max(0, Math.min(1, tone.volume)) * INSTRUMENTS[this.instrument].level)
  }

  private load(folder: string, midi: number): Promise<AudioBuffer | null> {
    const clamped = Math.max(MIN_SAMPLE, Math.min(MAX_SAMPLE, Math.round(midi)))
    const key = `${folder}/${sampleName(clamped)}`
    let pending = this.buffers.get(key)
    if (!pending) {
      const ctx = this.context ?? new OfflineAudioContext(1, 1, 44100)
      pending = fetch(`${this.sampleBase}/${key}.mp3`)
        .then(response => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
        .then(data => ctx.decodeAudioData(data))
        .then(buffer => { this.ready.set(key, buffer); return buffer })
        .catch(() => null)
      this.buffers.set(key, pending)
    }
    return pending
  }

  /** Loads every recording the events need, so the first bar doesn't wait on the network. */
  async prepare(events: GuitarEvent[], tuning: number[], capo: number) {
    const wanted = new Set<string>()
    const add = (folder: string, midi: number) => wanted.add(`${folder}|${midi}`)
    const { folder, muted } = INSTRUMENTS[this.instrument]
    for (const event of events) {
      if (event.kind === "strum") {
        event.frets.forEach((fret, i) => { if (fret !== null) add(event.technique === "palm-mute" && muted ? muted : folder, tuning[i] + fret + capo) })
      } else {
        const open = tuning[6 - event.string]
        if (event.technique === "harmonic") add("guitar_harmonics", open + capo + (HARMONICS[event.fret] ?? 12))
        else add(event.technique === "palm-mute" && muted ? muted : folder, open + event.fret + capo)
      }
    }
    if (this.tone.noise > 0) add("guitar_fret_noise", 52)
    await Promise.all([...wanted].map(entry => { const [f, m] = entry.split("|"); return this.load(f, Number(m)) }))
  }

  /** Loads the open strings and the first frets in the background. */
  warm(tuning: number[]) {
    const { folder } = INSTRUMENTS[this.instrument]
    for (const open of tuning) for (let fret = 0; fret <= 5; fret++) void this.load(folder, open + fret)
  }

  private buffer(folder: string, midi: number): { buffer: AudioBuffer; rate: number } | null {
    const target = Math.round(midi)
    for (let distance = 0; distance <= 6; distance++) {
      for (const candidate of [target - distance, target + distance]) {
        const found = this.ready.get(`${folder}/${sampleName(Math.max(MIN_SAMPLE, Math.min(MAX_SAMPLE, candidate)))}`)
        if (found) return { buffer: found, rate: 2 ** ((midi - candidate) / 12) }
      }
    }
    return null
  }

  /** Cuts every voice and every scheduled note at once. */
  stop() {
    this.generation++
    for (const timer of this.timers) clearTimeout(timer)
    this.timers.clear()
    if (!this.context) return
    const now = this.context.currentTime
    for (const voice of this.all) {
      voice.gain.gain.cancelScheduledValues(now)
      voice.gain.gain.setTargetAtTime(0, now, 0.03)
      try { voice.source.stop(now + 0.2) } catch { /* already stopped */ }
    }
    this.all.clear()
    this.voices = [null, null, null, null, null, null]
  }

  /** Stops whatever rings on a string, the way a fretting hand lifts. */
  private cut(index: number, at: number, fade = 0.012) {
    const voice = this.voices[index]
    if (!voice || voice.start > at) return
    voice.gain.gain.cancelScheduledValues(at)
    voice.gain.gain.setTargetAtTime(0, at, fade)
    try { voice.source.stop(at + fade * 8) } catch { /* already set */ }
    this.voices[index] = null
  }

  /** Schedules events (timed in beats) from `startAt` seconds on the audio clock. Returns when the last one ends. */
  schedule(events: GuitarEvent[], options: {
    tempo: number; swing?: number; tuning: number[]; capo: number; detune: number[]; startAt: number
  }): number {
    const { tempo, swing = 0, tuning, capo, detune, startAt } = options
    const generation = this.generation
    const spb = 60 / tempo
    let end = startAt
    let lastChord = ""
    for (const event of events) {
      const jitter = (Math.random() - 0.5) * this.tone.humanize * 0.018
      const time = startAt + beatTime(event.at, tempo, swing) + jitter
      const length = event.duration * spb
      if (event.kind === "strum") {
        if (event.chord && lastChord && event.chord !== lastChord && this.tone.noise > 0 && Math.random() < 0.55)
          this.squeak(time - 0.05, Math.floor(Math.random() * 4) + 2)
        if (event.chord) lastChord = event.chord
        end = Math.max(end, this.strum(event, time, length, tuning, capo, detune, generation))
      } else {
        end = Math.max(end, this.note(event, time, length, tuning, capo, detune, generation))
      }
    }
    return end
  }

  private strum(event: StrumEvent, time: number, length: number, tuning: number[], capo: number, detune: number[], generation: number) {
    const [lowString, highString] = event.strings ?? [6, 1]
    const order = [0, 1, 2, 3, 4, 5].filter(i => 6 - i <= lowString && 6 - i >= highString && event.frets[i] !== null)
    if (event.direction === "up") order.reverse()
    const spread = (this.tone.strumSpeed / 1000) * (event.velocity && event.velocity < 0.5 ? 0.8 : 1)
    let end = time
    order.forEach((index, step) => {
      const fret = event.frets[index]! + capo
      const wobble = 1 + (Math.random() - 0.5) * this.tone.humanize * 0.5
      const at = time + step * spread * wobble
      const taper = 1 - step * 0.035
      end = Math.max(end, this.voice({
        index, midi: tuning[index] + fret, fret, at, length: Math.max(length, 0.2) + 1.6,
        velocity: (event.velocity ?? 0.8) * taper * (1 + (Math.random() - 0.5) * this.tone.humanize * 0.2),
        technique: event.technique, detune: detune[index] ?? 0, chord: event.chord, shape: event.frets.map(f => (f === null ? null : f + capo)), generation, fromStrum: true,
      }))
    })
    return end
  }

  private note(event: NoteEvent, time: number, length: number, tuning: number[], capo: number, detune: number[], generation: number) {
    const index = 6 - event.string
    const open = tuning[index]
    if (event.technique === "harmonic") {
      return this.voice({ index, midi: open + capo + (HARMONICS[event.fret] ?? 12), fret: event.fret + capo, at: time, length: Math.max(length, 2), velocity: event.velocity ?? 0.7, technique: "harmonic", detune: detune[index] ?? 0, generation })
    }
    const fret = event.fret + capo
    return this.voice({
      index, midi: open + fret, fret, at: time, length, velocity: event.velocity ?? 0.75, technique: event.technique,
      bend: event.bend, to: event.to === undefined ? undefined : event.to + capo, detune: detune[index] ?? 0, generation,
      chord: event.chord, shape: event.shape?.map(f => (f === null ? null : f + capo)),
    })
  }

  private voice(spec: {
    index: number; midi: number; fret: number; at: number; length: number; velocity: number; technique?: string
    bend?: number; to?: number; detune: number; chord?: string; shape?: (number | null)[]; generation: number; fromStrum?: boolean
  }): number {
    const ctx = this.context
    if (!ctx) return spec.at
    const { index, at, technique } = spec
    const { folder, muted } = INSTRUMENTS[this.instrument]
    const dampened = technique === "palm-mute" || technique === "dead"
    const source = technique === "harmonic" ? "guitar_harmonics" : technique === "palm-mute" && muted ? muted : folder
    const found = this.buffer(source, spec.midi) ?? this.buffer(folder, spec.midi)
    this.cut(index, at, technique === "hammer" || technique === "pull" ? 0.006 : 0.015)
    this.emit({ string: 6 - index, fret: spec.fret, midi: spec.midi, time: at, velocity: spec.velocity, technique, chord: spec.chord, shape: spec.shape }, spec.generation)
    if (!found) return at

    const node = ctx.createBufferSource()
    node.buffer = found.buffer
    node.playbackRate.value = found.rate
    node.detune.value = spec.detune
    const gain = ctx.createGain()
    const level = Math.max(0.02, Math.min(1.2, spec.velocity)) ** 1.4 * (technique === "dead" ? 0.5 : 1)
    const legato = technique === "hammer" || technique === "pull" || technique === "slide-into"
    const extra: AudioNode[] = []
    let chain: AudioNode = node
    if (dampened || spec.velocity < 0.5) {
      const damp = ctx.createBiquadFilter()
      damp.type = "lowpass"
      damp.frequency.value = technique === "dead" ? 380 : technique === "palm-mute" ? 1100 : 2400 + spec.velocity * 4000
      damp.Q.value = 0.6
      chain.connect(damp)
      chain = damp
      extra.push(damp)
    }
    const pan = ctx.createStereoPanner()
    pan.pan.value = (index - 2.5) * 0.06
    chain.connect(gain).connect(pan).connect(this.input)
    extra.push(pan)

    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level * (legato ? 0.62 : 1), at + (legato ? 0.008 : 0.002))
    let stop: number
    if (technique === "dead") {
      gain.gain.setTargetAtTime(0, at + 0.01, 0.02)
      stop = at + 0.15
    } else if (technique === "palm-mute") {
      gain.gain.setTargetAtTime(0, at + 0.03, 0.09)
      stop = at + Math.min(spec.length, 0.6) + 0.1
    } else {
      const ring = technique === "let-ring" || technique === "harmonic" ? spec.length + 2.5 : spec.length
      gain.gain.setTargetAtTime(0, at + ring, spec.fromStrum ? 0.09 : 0.05)
      stop = at + ring + 0.5
    }

    /* Pitch: bends and releases, slides fret by fret, vibrato that settles in. */
    if (technique === "bend" || technique === "release") {
      const cents = (spec.bend ?? 2) * 100
      const rise = Math.min(0.18, spec.length * 0.35)
      if (technique === "bend") {
        node.detune.setValueAtTime(spec.detune, at + 0.04)
        node.detune.linearRampToValueAtTime(spec.detune + cents, at + 0.04 + rise)
      } else {
        node.detune.setValueAtTime(spec.detune + cents, at)
        node.detune.linearRampToValueAtTime(spec.detune, at + rise + 0.05)
      }
    } else if (technique === "slide" && spec.to !== undefined && spec.to !== spec.fret) {
      const steps = spec.to - spec.fret
      const travel = Math.min(0.35, spec.length * 0.6)
      const count = Math.abs(steps)
      for (let s = 1; s <= count; s++) {
        node.detune.setValueAtTime(spec.detune + Math.sign(steps) * s * 100, at + 0.06 + (travel * s) / count)
      }
      this.emit({ string: 6 - index, fret: spec.to, midi: spec.midi + steps, time: at + 0.06 + travel, velocity: spec.velocity * 0.6, technique: "slide-into" }, spec.generation)
    }
    if (technique === "vibrato" || (technique === "bend" && spec.length > 0.5)) {
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 5.4 + Math.random() * 0.8
      const depth = ctx.createGain()
      depth.gain.setValueAtTime(0, at)
      depth.gain.linearRampToValueAtTime(technique === "vibrato" ? 28 : 18, at + 0.25)
      lfo.connect(depth).connect(node.detune)
      lfo.start(at)
      lfo.stop(stop)
      extra.push(lfo, depth)
    }
    if (!legato && !dampened && this.tone.noise > 0 && spec.velocity > 0.55) this.pick(at, spec.velocity, pan)

    node.start(at, legato ? 0.03 : 0)
    node.stop(stop)
    const voice: Voice = { source: node, gain, start: at, extra }
    this.voices[index] = voice
    this.all.add(voice)
    node.onended = () => {
      this.all.delete(voice)
      for (const n of extra) n.disconnect()
      gain.disconnect()
    }
    return stop
  }

  /* A pick's tick: a very short, bright noise burst under the note. */
  private pick(at: number, velocity: number, into: AudioNode) {
    const ctx = this.context!
    const length = Math.floor(ctx.sampleRate * 0.012)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
    const node = ctx.createBufferSource()
    node.buffer = buffer
    const band = ctx.createBiquadFilter()
    band.type = "bandpass"
    band.frequency.value = 3800
    band.Q.value = 0.9
    const gain = ctx.createGain()
    gain.gain.value = 0.05 * velocity * this.tone.noise
    node.connect(band).connect(gain).connect(into)
    node.start(at)
    node.onended = () => { band.disconnect(); gain.disconnect() }
  }

  /* A finger moving on wound strings between chords. */
  private squeak(at: number, string: number) {
    const found = this.buffer("guitar_fret_noise", 52)
    if (!found || !this.context) return
    const node = this.context.createBufferSource()
    node.buffer = found.buffer
    node.playbackRate.value = 0.9 + Math.random() * 0.3
    const gain = this.context.createGain()
    gain.gain.value = 0.06 * this.tone.noise
    node.connect(gain).connect(this.input)
    node.start(Math.max(this.context.currentTime, at), 0, 0.25)
    node.onended = () => gain.disconnect()
    void string
  }

  private emit(note: PlayedNote, generation: number) {
    const ctx = this.context!
    const delay = Math.max(0, (note.time - ctx.currentTime + (ctx.outputLatency || ctx.baseLatency || 0)) * 1000)
    const timer = setTimeout(() => {
      this.timers.delete(timer)
      if (generation !== this.generation) return
      for (const listener of this.listeners) listener(note)
    }, delay)
    this.timers.add(timer)
  }

  /* ---------- Ears ---------- */

  /** Records frames from the analyser until `until` on the audio clock. */
  listen(until: number, pitch = false): Promise<Frame[]> {
    const ctx = this.context!
    const analyser = this.nodes.analyser
    const time = new Float32Array(analyser.fftSize)
    const spectrum = new Float32Array(analyser.frequencyBinCount)
    const frames: Frame[] = []
    const generation = this.generation
    return new Promise(resolve => {
      const tick = () => {
        if (generation !== this.generation || ctx.currentTime > until) {
          clearInterval(timer)
          resolve(frames)
          return
        }
        analyser.getFloatTimeDomainData(time)
        analyser.getFloatFrequencyData(spectrum)
        frames.push(analyseFrame(time, spectrum, ctx.sampleRate, ctx.currentTime, pitch || frames.length % 2 === 0))
      }
      const timer = setInterval(tick, 12)
    })
  }

  /** Plays each open string alone and measures its pitch against the tuning. */
  async checkTuning(tuning: number[], detune: number[]): Promise<TuningReading[]> {
    const ctx = this.context!
    const readings: TuningReading[] = []
    for (let index = 0; index < 6; index++) {
      this.stop()
      const midi = tuning[index]
      await this.prepare([{ kind: "note", at: 0, string: 6 - index, fret: 0, duration: 1 }], tuning, 0)
      const at = ctx.currentTime + 0.05
      this.voice({ index, midi, fret: 0, at, length: 0.9, velocity: 0.8, detune: detune[index] ?? 0, generation: this.generation })
      const frames = await this.listen(at + 0.75, true)
      const usable = frames.filter(frame => frame.at > at + 0.18 && frame.hz && frame.clarity > 0.8)
      const target = midiToHz(midi)
      const fits = usable.map(frame => fold(frame.hz!, target)).sort((a, b) => a - b)
      const heard = fits.length ? fits[Math.floor(fits.length / 2)] : null
      readings.push({
        string: 6 - index, target: noteName(midi), heardHz: heard ? Math.round(heard * 100) / 100 : null,
        centsOff: heard ? Math.round(1200 * Math.log2(heard / target)) : null,
      })
    }
    this.stop()
    return readings
  }

  /** Compares what was planned with what the analyser heard. */
  report(frames: Frame[], planned: { at: number; midis: number[]; label: string; attack?: number; ringing?: boolean }[], startedAt: number, endedAt: number): HeardReport {
    const peak = frames.reduce((max, frame) => Math.max(max, frame.peak), 0)
    const peakDb = peak > 0 ? Math.round(20 * Math.log10(peak) * 10) / 10 : -120
    const loud = frames.filter(frame => frame.rms > 0.004)
    const brightness = loud.length ? Math.round(loud.reduce((sum, f) => sum + f.centroid, 0) / loud.length) : 0
    /* Onsets: the level jumping up after a quieter moment. */
    const onsets: number[] = []
    for (let i = 3; i < frames.length; i++) {
      const before = Math.max(frames[i - 3].rms, frames[i - 2].rms, 0.002)
      if (frames[i].rms > before * 1.45 && frames[i].rms > 0.01 && (!onsets.length || frames[i].at - onsets[onsets.length - 1] > 0.07)) onsets.push(frames[i].at)
    }
    let heard = 0
    let timingTotal = 0
    let timingCount = 0
    const moments: HeardReport["moments"] = []
    for (const plan of planned) {
      const window = frames.filter(frame => frame.at >= plan.at + 0.1 && frame.at <= plan.at + 0.24)
      const chroma = new Array(12).fill(0)
      for (const frame of window) frame.chroma.forEach((v, i) => { chroma[i] += v })
      const wanted = [...new Set(plan.midis.map(m => ((Math.round(m) % 12) + 12) % 12))]
      const ranked = chroma.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0])
      let top = ranked.slice(0, wanted.length + 1).filter(([v]) => v > 0).map(([, i]) => i)
      if (plan.midis.length === 1) {
        /* One note: trust the pitch detector, which finds the fundamental even when an overtone is louder. */
        const target = midiToHz(plan.midis[0])
        const pitched = frames
          .filter(frame => frame.at >= plan.at + 0.05 && frame.at <= plan.at + 0.22 && frame.hz && frame.clarity > 0.7)
          .map(frame => fold(frame.hz!, target))
          .sort((a, b) => a - b)
        if (pitched.length) {
          const found = ((Math.round(hzToMidi(pitched[Math.floor(pitched.length / 2)])) % 12) + 12) % 12
          /* Notes left ringing under it (fingerpicking) can be louder: then the note may show in either reading. */
          top = plan.ringing ? [found, ...ranked.slice(0, 3).map(([, i]) => i)] : [found]
        }
      }
      const match = wanted.length ? wanted.filter(pc => top.includes(pc)).length / wanted.length : 0
      if (match >= 0.5) heard++
      const attack = plan.attack ?? plan.at
      const near = onsets.reduce((best, t) => (Math.abs(t - attack) < Math.abs(best - attack) ? t : best), Infinity)
      if (Number.isFinite(near) && Math.abs(near - attack) < 0.12) {
        timingTotal += Math.abs(near - attack) * 1000
        timingCount++
      }
      if (moments.length < 48) {
        moments.push({
          at: Math.round(((plan.attack ?? plan.at) - startedAt) * 100) / 100,
          planned: plan.label,
          heard: top.slice(0, Math.max(1, wanted.length)).map(pc => ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][pc]).join(" ") || "silence",
          match: Math.round(match * 100) / 100,
        })
      }
    }
    const accuracy = planned.length ? heard / planned.length : 0
    const timing = timingCount ? Math.round(timingTotal / timingCount) : 0
    const clipping = peakDb > -0.3
    const parts = [
      `Heard ${heard} of ${planned.length} planned ${planned.length === 1 ? "moment" : "moments"} at the right pitch (${Math.round(accuracy * 100)}%)`,
      timingCount ? `attacks landed within ${timing} ms of the beat on average` : "no clear attacks were found",
      clipping ? "the output clipped: lower the volume or drive" : peakDb < -30 ? "it was very quiet: raise the volume" : `peak level ${peakDb} dB`,
    ]
    return {
      summary: parts.join("; ") + ".",
      durationSeconds: Math.round((endedAt - startedAt) * 100) / 100,
      peakDb, clipping, notesPlanned: planned.length, notesHeard: heard, pitchAccuracy: Math.round(accuracy * 100) / 100,
      timingErrorMs: timing, brightnessHz: brightness, moments,
    }
  }

  get now() {
    return this.context?.currentTime ?? 0
  }
}

export type Frame = { at: number; rms: number; peak: number; hz: number | null; clarity: number; centroid: number; chroma: number[] }

function analyseFrame(time: Float32Array, spectrum: Float32Array, sampleRate: number, at: number, pitch: boolean): Frame {
  let sum = 0
  let peak = 0
  for (let i = time.length - 2048; i < time.length; i++) {
    const v = time[i]
    sum += v * v
    const a = Math.abs(v)
    if (a > peak) peak = a
  }
  const rms = Math.sqrt(sum / 2048)
  const chroma = new Array(12).fill(0)
  const binHz = sampleRate / 2 / spectrum.length
  let weighted = 0
  let total = 0
  for (let bin = Math.ceil(70 / binHz); bin < Math.min(spectrum.length, Math.floor(2200 / binHz)); bin++) {
    const magnitude = 10 ** (spectrum[bin] / 20)
    if (magnitude < 1e-5) continue
    const hz = bin * binHz
    const midi = hzToMidi(hz)
    const nearest = Math.round(midi)
    if (Math.abs(midi - nearest) > 0.35) continue
    /* Lower partials carry the notes; weigh them up so overtones don't win. */
    chroma[((nearest % 12) + 12) % 12] += magnitude * (hz < 700 ? 1.6 : 1)
  }
  for (let bin = 1; bin < spectrum.length; bin++) {
    const magnitude = 10 ** (spectrum[bin] / 20)
    weighted += magnitude * bin * binHz
    total += magnitude
  }
  const { hz, clarity } = pitch && rms > 0.003 ? detectPitch(time, sampleRate) : { hz: null, clarity: 0 }
  return { at, rms, peak, hz, clarity, centroid: total ? weighted / total : 0, chroma }
}

/* Normalised autocorrelation over the first 2048 samples; good enough for one string at a time. */
function detectPitch(whole: Float32Array, sampleRate: number): { hz: number | null; clarity: number } {
  const size = Math.min(2048 + Math.floor(sampleRate / 60), whole.length)
  /* The analyser's buffer runs oldest to newest: read the newest audio. */
  const buffer = whole.subarray(whole.length - size)
  const minLag = Math.floor(sampleRate / 1400)
  const maxLag = Math.floor(sampleRate / 60)
  let best = -1
  let bestLag = 0
  const span = size - maxLag
  let e0 = 0
  for (let i = 0; i < span; i++) e0 += buffer[i] * buffer[i]
  let eLag = 0
  for (let i = minLag; i < minLag + span; i++) eLag += buffer[i] * buffer[i]
  const scores: number[] = []
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0
    for (let i = 0; i < span; i++) c += buffer[i] * buffer[i + lag]
    scores[lag] = c / Math.sqrt(e0 * eLag || 1)
    eLag += buffer[lag + span] * buffer[lag + span] - buffer[lag] * buffer[lag]
  }
  /* The first peak that comes close to the best avoids octave-low mistakes. */
  for (let lag = minLag; lag <= maxLag; lag++) if (scores[lag] > best) { best = scores[lag]; bestLag = lag }
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (scores[lag] > best * 0.9 && scores[lag] >= scores[lag - 1] && scores[lag] >= scores[lag + 1]) { bestLag = lag; break }
  }
  if (best < 0.5) return { hz: null, clarity: best }
  const a = scores[bestLag - 1] ?? scores[bestLag]
  const b = scores[bestLag]
  const c = scores[bestLag + 1] ?? scores[bestLag]
  const shift = (a - c) / (2 * (a - 2 * b + c) || 1)
  return { hz: sampleRate / (bestLag + (Number.isFinite(shift) ? shift : 0)), clarity: best }
}

/* Moves a reading by octaves to the octave nearest the target. */
function fold(hz: number, target: number) {
  let value = hz
  while (value > target * 1.5) value /= 2
  while (value < target / 1.5) value *= 2
  return value
}

const curves = new Map<number, Float32Array<ArrayBuffer>>()
function driveCurve(amount: number): Float32Array<ArrayBuffer> {
  const key = Math.round(amount * 50)
  const cached = curves.get(key)
  if (cached) return cached
  const n = 2048
  const curve = new Float32Array(new ArrayBuffer(n * 4))
  const k = 1 + key * 1.2
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = Math.tanh(k * x) / Math.tanh(k) * 0.9 + (x > 0 ? 0.02 : 0) * amount
  }
  curves.set(key, curve)
  return curve
}
