"use client"

/* /labs/guitar: the guitar, playable right here, and the one line that hands it to an AI.

   The instrument on the page is the same UI SDK primitive the npx server drives; here a visitor
   presses the buttons, there an agent calls the same actions over MCP. */

import { AudioLines, Check, Copy, Ear, FlaskConical, Music2, SlidersHorizontal } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Button } from "@/components/ui/button"
import { GuitarLab, useGuitar } from "@/labs/guitar/ui"
import { PORCH_LIGHT } from "@/labs/guitar/songs"
import { trackCopy } from "@site/lib/track-copy"
import { GuitarElement } from "../../../labs/web-guitar"

import "./labs.css"

function CopyBlock({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      trackCopy("install_copy", "labs-guitar")
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* Clipboard blocked: the text stays selectable. */
    }
  }
  return (
    <div className="lab-command">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : `Copy: ${label}`}
          className="lab-copy grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Check aria-hidden className="size-4 text-cut" data-visible={copied} />
          <Copy aria-hidden className="size-4" data-visible={!copied} />
        </button>
      </div>
      <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap"><code>{code}</code></pre>
    </div>
  )
}

function Actions() {
  const api = useGuitar()
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" onClick={() => { void api.playSong(PORCH_LIGHT) }}>Play a tune</Button>
      <Button variant="default" onClick={() => { void api.strum("G") }}>Strum G</Button>
      <Button variant="default" onClick={() => { api.drift(30) }}>Knock it out of tune</Button>
      <Button variant="default" onClick={() => { void api.checkTuning() }}>Check tuning</Button>
      <Button variant="default" onClick={() => { api.tuneUp() }}>Tune up</Button>
      <Button variant="ghost" onClick={() => { api.stop() }}>Stop</Button>
    </div>
  )
}

const ABILITIES = [
  { Icon: Music2, t: "Plays", d: "Chords, strum patterns, fingerpicking, single notes, ASCII tab and whole songs in sections. Ask for a song and it looks up the chords." },
  { Icon: Ear, t: "Listens", d: "After every phrase the guitar reports what came out: notes heard, pitch accuracy, timing and level. The AI uses it to check its own playing." },
  { Icon: AudioLines, t: "Tunes", d: "Knock the strings out and it plucks each one, hears how far off it is and turns the peg, like a player with a tuner." },
  { Icon: SlidersHorizontal, t: "Shapes the sound", d: "Six guitars, ten tunings, capo, tempo, swing, EQ, drive, chorus, delay, room, strum speed and human feel." },
]

const STEPS = [
  { n: "1", t: "Runs on your machine", d: "The npx command starts a small MCP server on your computer. Your AI talks to it over stdio." },
  { n: "2", t: "Opens the guitar", d: "It serves this guitar on 127.0.0.1 with a one-time token and opens it in your browser. Click Turn on sound once." },
  { n: "3", t: "Your AI plays", d: "Every tool call becomes a UI SDK action on the guitar, and the answer carries what it heard. Nothing goes through our servers." },
]

export function GuitarLabPage() {
  const [renderer, setRenderer] = React.useState("react")
  React.useEffect(() => {
    try {
      const saved = sessionStorage.getItem("framework") ?? localStorage.getItem("framework")
      if (saved === "solid" || saved === "web-components") setRenderer(saved)
    } catch { /* Storage is optional. */ }
  }, [])
  const flag = renderer === "solid" ? "--solid" : renderer === "web-components" ? "--web" : ""
  const Instrument = renderer === "web-components" ? GuitarElement : GuitarLab
  const command = `keyframery guitar${flag ? " " + flag : ""}`
  const desktop = `{
  "mcpServers": {
    "guitar": { "command": "npx", "args": ["-y", "keyframery", "guitar"${flag ? `, "${flag}"` : ""}] }
  }
}`
  return (
    <div className="kf-ed kf-labs">
      <header className="lab-header">
        <p className="lab-crumb">
          <FlaskConical aria-hidden />
          <Link href="/labs" className="hover:text-foreground">Labs</Link>
          <span aria-hidden> · </span>Guitar
        </p>
        <h1>
          Give your AI a guitar.
          <span className="block text-muted-foreground"> It plays, and it hears itself.</span>
        </h1>
        <div className="grid min-w-0 gap-5">
          <p className="lab-lede">
            A real-sounding guitar in your browser that any MCP client can play: Claude, Cursor, Codex. It listens to what it played and tells the
            AI, so it can tune itself and fix its own mistakes. Built on UI SDK.
          </p>
          <div className="grid min-w-0 justify-items-start gap-3">
            <SegmentedControl
              aria-label="Guitar app framework"
              className="max-sm:[--segmented-control-item-padding:0.5rem]"
              value={renderer}
              onValueChange={next => {
                if (next !== "react" && next !== "solid" && next !== "web-components") return
                setRenderer(next)
                try {
                  sessionStorage.setItem("framework", next)
                  localStorage.setItem("framework", next)
                } catch { /* Keep the selection for this page. */ }
              }}
            >
              <SegmentedControlItem value="react">React</SegmentedControlItem>
              <SegmentedControlItem value="solid">Solid</SegmentedControlItem>
              <SegmentedControlItem value="web-components">Web Components</SegmentedControlItem>
            </SegmentedControl>
            <div className="w-full min-w-0">
              <CopyBlock key={renderer} label="Run it" code={`npx ${command}`} />
            </div>
          </div>
        </div>
      </header>

      <section aria-label="Try the guitar">
        <Instrument>
          <Actions />
        </Instrument>
      </section>

      <section aria-labelledby="labs-can" className="lab-section">
        <h2 id="labs-can">What your AI can do with it</h2>
        <ul className="mt-8 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {ABILITIES.map(item => (
            <li key={item.t}>
              <item.Icon aria-hidden className="mb-4 size-5 text-cut" />
              <p className="text-[17px] font-semibold tracking-tight">{item.t}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{item.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="labs-setup" className="lab-section grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <div className="min-w-0">
          <h2 id="labs-setup">Add it to your AI</h2>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">
            Needs Node 18 or later. Then ask: &ldquo;play me something on the guitar&rdquo;, &ldquo;tune it&rdquo;, or name a song.
          </p>
        </div>
        <div className="grid min-w-0 gap-4">
          <CopyBlock label="Claude Code" key={renderer + "-claude"} code={`claude mcp add guitar -- npx -y ${command}`} />
          <CopyBlock label="Claude Desktop, Cursor and other MCP clients" key={renderer + "-desktop"} code={desktop} />
        </div>
      </section>

      <section aria-labelledby="labs-how" className="lab-section">
        <h2 id="labs-how">How it works</h2>
        <ol className="mt-8 grid gap-x-10 gap-y-7 md:grid-cols-3">
          {STEPS.map(step => (
            <li key={step.n}>
              <span className="grid size-8 place-items-center rounded-full border border-[var(--ed-line)] bg-[var(--ed-panel)] text-sm font-medium">{step.n}</span>
              <p className="mt-5 text-[17px] font-semibold tracking-tight">{step.t}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-16 border-t border-[var(--ed-line)] pt-7 text-[13px] leading-relaxed text-muted-foreground">
        Guitar sounds: FluidR3 GM SoundFont by Frank Wen, converted by Benjamin Gleitzman ({" "}
        <a className="underline underline-offset-4 hover:text-foreground" href="https://github.com/gleitz/midi-js-soundfonts">midi-js-soundfonts</a>), licensed{" "}
        <a className="underline underline-offset-4 hover:text-foreground" href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Songs are never
        shipped: your AI looks up chords and plays them live.
      </p>
    </div>
  )
}
