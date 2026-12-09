"use client"

import { createAgent } from "@ui-sdk/react/agent"

import { Button } from "@/components/ui/button"
import type { Song } from "@/components/core/guitar-theory"
import { GuitarLab, useGuitar } from "@/components/ui/guitar"

export const meta = { name: "Guitar", group: "Labs" }

/* An original tune, so the demo carries nobody's song. */
export const PORCH_LIGHT: Song = {
  title: "Porch Light",
  tempo: 92,
  beatsPerBar: 4,
  sections: [
    { name: "intro", bars: [{ chords: ["G"], fingerpick: "p 3 2 1 2 3 2 3" }, { chords: ["Em"], fingerpick: "p 3 2 1 2 3 2 3" }, { chords: ["Cadd9"], fingerpick: "p 3 2 1 2 3 2 3" }, { chords: ["D"], fingerpick: "p 3 2 1 2 3 2 3" }] },
    { name: "verse", bars: [{ chords: ["G"], pattern: "D-DU-UDU" }, { chords: ["Em"], pattern: "D-DU-UDU" }, { chords: ["C", "D"], pattern: "D-DU-UDU" }, { chords: ["G"], pattern: "D-DU-UDU" }] },
    {
      name: "lick",
      bars: [{
        notes: [
          { beat: 0, string: 3, fret: 7, beats: 0.5 }, { beat: 0.5, string: 3, fret: 9, beats: 0.5, technique: "hammer" },
          { beat: 1, string: 2, fret: 8, beats: 1, technique: "bend", bend: 2 }, { beat: 2, string: 2, fret: 8, beats: 0.5, technique: "release", bend: 2 },
          { beat: 2.5, string: 3, fret: 9, beats: 0.5 }, { beat: 3, string: 3, fret: 7, beats: 1, technique: "vibrato" },
        ],
      }, { chords: ["G"], pattern: "D-------" }],
    },
  ],
}

const agent = typeof window === "undefined" ? undefined : createAgent({ allow: () => true })
if (typeof window !== "undefined") (window as unknown as { kfGuitarAgent?: typeof agent }).kfGuitarAgent = agent

function Actions() {
  const api = useGuitar()
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" onClick={() => { void api.playSong(PORCH_LIGHT) }}>Play Porch Light</Button>
      <Button variant="default" onClick={() => { void api.strum("G") }}>Strum G</Button>
      <Button variant="default" onClick={() => { void api.checkTuning() }}>Check tuning</Button>
      <Button variant="default" onClick={() => { api.drift(30) }}>Knock out of tune</Button>
      <Button variant="ghost" onClick={() => { api.stop() }}>Stop</Button>
    </div>
  )
}

export default function GuitarDemo() {
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-6 p-6">
      <GuitarLab>
        <Actions />
      </GuitarLab>
    </div>
  )
}
