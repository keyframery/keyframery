"use client"

/* /labs/guitar: the guitar, playable right here, and the one line that hands it to an AI.

   The instrument on the page is the same UI SDK primitive the npx server drives; here a visitor
   presses the buttons, there an agent calls the same actions over MCP. */

import { Check, Copy } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { GuitarLab, useGuitar } from "@/labs/guitar/ui"
import { PORCH_LIGHT } from "@/labs/guitar/songs"
import { cn } from "@/lib/utils"
import { trackCopy } from "@site/lib/track-copy"

const NPX = "npx keyframery guitar"
const CLAUDE_CODE = "claude mcp add guitar -- npx -y keyframery guitar"
const DESKTOP = `{
  "mcpServers": {
    "guitar": { "command": "npx", "args": ["-y", "keyframery", "guitar"] }
  }
}`

function CopyBlock({ label, code, multiline }: { label: string; code: string; multiline?: boolean }) {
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
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-[12.5px] leading-none font-medium text-muted-foreground">{label}</span>
      <div className="relative rounded-xl bg-muted/60 ring-1 ring-border">
        <pre className={cn("overflow-x-auto py-3 pr-12 pl-4 font-mono text-[13px] leading-relaxed", !multiline && "whitespace-pre")}>
          <code>{code}</code>
        </pre>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : `Copy: ${label}`}
          className="absolute top-2 right-2 grid size-8 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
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
  { t: "Plays", d: "Chords, strum patterns, fingerpicking, single notes, ASCII tab and whole songs in sections. Ask for a song and it looks up the chords." },
  { t: "Listens", d: "After every phrase the guitar reports what came out: notes heard, pitch accuracy, timing and level. The AI uses it to check its own playing." },
  { t: "Tunes", d: "Knock the strings out and it plucks each one, hears how far off it is and turns the peg, like a player with a tuner." },
  { t: "Shapes the sound", d: "Six guitars, ten tunings, capo, tempo, swing, EQ, drive, chorus, delay, room, strum speed and human feel." },
]

const STEPS = [
  { n: "1", t: "Runs on your machine", d: "The npx command starts a small MCP server on your computer. Your AI talks to it over stdio." },
  { n: "2", t: "Opens the guitar", d: "It serves this guitar on 127.0.0.1 with a one-time token and opens it in your browser. Click Turn on sound once." },
  { n: "3", t: "Your AI plays", d: "Every tool call becomes a UI SDK action on the guitar, and the answer carries what it heard. Nothing goes through our servers." },
]

export function GuitarLabPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col px-4 pt-14 pb-24 sm:px-6 md:pt-20">
      <header className="flex max-w-[760px] flex-col">
        <p className="text-[13px] font-medium text-muted-foreground">
          <Link href="/labs" className="hover:text-foreground">Labs</Link>
          <span aria-hidden> · </span>Guitar
        </p>
        <h1 className="mt-4 text-[36px] leading-[1.05] font-semibold tracking-tight text-balance md:text-[54px]">
          Give your AI a guitar.
          <span className="text-muted-foreground"> It plays, and it hears itself.</span>
        </h1>
        <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed text-pretty text-muted-foreground">
          A real-sounding guitar in your browser that any MCP client can play: Claude, Cursor, Codex. It listens to what it played and tells the
          AI, so it can tune itself and fix its own mistakes. Built on UI SDK.
        </p>
        <div className="mt-8 max-w-[520px]">
          <CopyBlock label="Run it" code={NPX} />
        </div>
      </header>

      <section aria-label="Try the guitar" className="mt-14">
        <GuitarLab>
          <Actions />
        </GuitarLab>
      </section>

      <section aria-labelledby="labs-can" className="mt-24">
        <h2 id="labs-can" className="text-[28px] leading-tight font-semibold tracking-tight md:text-[36px]">What your AI can do with it</h2>
        <ul className="mt-8 grid gap-px overflow-hidden rounded-2xl bg-border md:grid-cols-2">
          {ABILITIES.map(item => (
            <li key={item.t} className="bg-background p-6 md:p-7">
              <p className="text-[17px] font-semibold tracking-tight">{item.t}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{item.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="labs-setup" className="mt-24 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <h2 id="labs-setup" className="text-[28px] leading-tight font-semibold tracking-tight md:text-[36px]">Add it to your AI</h2>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">
            Needs Node 18 or later. Then ask: &ldquo;play me something on the guitar&rdquo;, &ldquo;tune it&rdquo;, or name a song.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <CopyBlock label="Claude Code" code={CLAUDE_CODE} />
          <CopyBlock label="Claude Desktop, Cursor and other MCP clients" code={DESKTOP} multiline />
        </div>
      </section>

      <section aria-labelledby="labs-how" className="mt-24">
        <h2 id="labs-how" className="text-[28px] leading-tight font-semibold tracking-tight md:text-[36px]">How it works</h2>
        <ol className="mt-8 grid gap-px overflow-hidden rounded-2xl bg-border md:grid-cols-3">
          {STEPS.map(step => (
            <li key={step.n} className="bg-background p-6 md:p-7">
              <span className="grid size-7 place-items-center rounded-full text-[12px] font-medium ring-1 ring-border">{step.n}</span>
              <p className="mt-5 text-[17px] font-semibold tracking-tight">{step.t}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{step.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-16 max-w-[80ch] text-[13px] leading-relaxed text-muted-foreground">
        Guitar sounds: FluidR3 GM SoundFont by Frank Wen, converted by Benjamin Gleitzman ({" "}
        <a className="underline underline-offset-4 hover:text-foreground" href="https://github.com/gleitz/midi-js-soundfonts">midi-js-soundfonts</a>), licensed{" "}
        <a className="underline underline-offset-4 hover:text-foreground" href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Songs are never
        shipped: your AI looks up chords and plays them live.
      </p>
    </div>
  )
}
