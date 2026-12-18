"use client"

/* The live pieces of the landing page. Every scene is a real Keyframery component playing its own demo. */

import * as React from "react"
import { RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { type PlayStep, useAutoplay } from "@/lib/autoplay"

import { MotionStyle, motionStyle, type MotionStyleValue, usePreference } from "@/components/primitives/preferences"
import * as tabs from "@/demos/tabs"
import { cn } from "@/lib/utils"
import { Demo, DemoFrame } from "@site/components/demo"
import type { DemoModule } from "@site/lib/demo-types"

import { CopyLines } from "./skill-terminal"

type SceneProps = { slug: string; className?: string; pad?: number; /** Change it to play the demo again. */ replayKey?: string | number }

export function Scene({ slug, className, pad, replayKey }: SceneProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(false)
  React.useEffect(() => {
    if (!box.current) return
    if (typeof IntersectionObserver === "undefined") {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true)
        observer.disconnect()
      }
    }, { rootMargin: "700px 0px" })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])
  if (!near) return <div ref={box} className={className} aria-hidden="true" />
  return <Demo slug={slug} className={className} pad={pad} fitHeight replayKey={replayKey} />
}

/* The landing page is always dark. Popups render at the end of <body>, outside the page's own .dark
   wrapper, so <body> carries the class too while the landing is open. */
export function ForceDark() {
  React.useEffect(() => {
    document.body.classList.add("dark")
    return () => document.body.classList.remove("dark")
  }, [])
  return null
}

/* ---------------------------------------------------------------- The same click, twice */

const TAB_ORDER = [3, 1, 2, 0]
const comparisonPlay: PlayStep[] = TAB_ORDER.flatMap((index) => [
  { click: `[data-side="still"] [role="tab"]:nth-of-type(${index + 1})`, wait: 0 },
  { click: `[data-side="moving"] [role="tab"]:nth-of-type(${index + 1})`, wait: 2200 },
])

/* Two copies of the same tabs. The left one has every transition and animation turned off, which is what
   UI SDK gives you before you add motion. A script clicks the same tab in both at the same moment. */
export function SameClick() {
  const root = React.useRef<HTMLDivElement>(null)
  const [run, setRun] = React.useState(0)
  const still: DemoModule = React.useMemo(() => ({ default: tabs.default, meta: tabs.meta }), [])
  useAutoplay(root, comparisonPlay, run)

  return (
    <div ref={root} className="grid gap-x-5 gap-y-8 md:grid-cols-2">
      {[
        { side: "still", name: "UI SDK", note: "as it ships: the tab changes at once", frame: "kf-still" },
        { side: "moving", name: "With Keyframery", note: "the key stretches across and the panel follows", frame: "" },
      ].map(({ side, name, note, frame }) => (
        <div key={side} data-side={side} className="min-w-0">
          <div className={cn("lp-pane lp-daylight kf-day", frame)}>
            {side === "moving" && <Button variant="ghost" size="icon" onClick={() => setRun((now) => now + 1)} aria-label="Replay the comparison" title="Replay both examples"
              className="absolute top-3 right-3 z-20 size-8 rounded-[10px] border border-border/70 bg-background/90 text-muted-foreground shadow-sm hover:text-foreground">
              <RotateCw aria-hidden className="size-3.5" />
            </Button>}
            <DemoFrame key={run} demo={still} slug={`tabs-${side}`} className="h-[320px]" pad={24} fitHeight replay={false} />
          </div>
          <p className="mt-3 text-[14.5px] leading-snug">
            <span className="font-medium">{name}</span> <span className="lp-muted">{note}</span>
          </p>
        </div>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- Motion styles */

const STYLES: { value: MotionStyleValue; name: string; pace: string; body: string }[] = [
  { value: "subtle", name: "Subtle", pace: "The default", body: "Quick fades and slides, no bounce. Reads like shadcn/ui." },
  { value: "calm", name: "Calm", pace: "1.35× slower", body: "No bounce. For dashboards, finance and long working sessions." },
  { value: "springy", name: "Springy", pace: "1×", body: "A small spring and pop. Feels physical without showing off." },
  { value: "snappy", name: "Snappy", pace: "0.6×", body: "Fast and crisp. For developer tools and dense apps." },
  { value: "playful", name: "Playful", pace: "1.15×", body: "Bigger springs, bolder pops. For consumer apps." },
]

/* Five cards that set the motion style for the whole page, and remember it. Subtle, the default,
   spans the row above the four expressive styles. */
export function StylePicker() {
  const { value } = usePreference(motionStyle)
  return (
    <MotionStyle preference={motionStyle}>
      <div role="radiogroup" aria-label="Motion style" className="grid gap-3 sm:grid-cols-2">
        {STYLES.map((s) => {
          const on = value === s.value
          return (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={(event) => motionStyle.set(s.value, { reason: "press", event: event.nativeEvent })}
              className={cn(
                "rounded-xl p-4 text-left outline-none ring-1 sm:first:col-span-2 transition-[scale,background-color,box-shadow] duration-[calc(200ms*var(--kf-speed,1))] ease-pop focus-visible:ring-2 focus-visible:ring-[#8098ff] active:scale-[0.98] motion-reduce:transition-none",
                on ? "bg-white/[0.08] ring-white/55" : "bg-white/[0.02] ring-white/10 hover:bg-white/[0.05]",
              )}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[15px] font-semibold">
                  <span aria-hidden="true" className={cn("size-2 rounded-full transition-colors", on ? "bg-white" : "bg-white/20")} />
                  {s.name}
                </span>
                <span className="text-[12.5px] tabular-nums text-white/45">{s.pace}</span>
              </span>
              <span className="mt-1.5 block text-[13.5px] leading-relaxed lp-muted">{s.body}</span>
            </button>
          )
        })}
      </div>
    </MotionStyle>
  )
}

/* A component beside the style picker. Choosing a style plays its demo again, so the difference between two
   styles is seen and not only read about. If the scene is off screen at that moment (on a phone it sits under
   the picker), it waits and plays when it comes into view. */
export function StyleScene({ slug }: { slug: string }) {
  const { value } = usePreference(motionStyle)
  const box = React.useRef<HTMLDivElement>(null)
  const [inView, setInView] = React.useState(false)
  const [played, setPlayed] = React.useState(value)
  React.useEffect(() => {
    if (!box.current) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.6 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])
  React.useEffect(() => {
    if (inView) setPlayed(value)
  }, [inView, value])
  return (
    <div ref={box} className="lp-pane lp-daylight kf-day">
      <Scene slug={slug} className="h-[290px]" pad={20} replayKey={played} />
    </div>
  )
}

/* The one line that sets a style, always showing the style that is chosen. */
export function StyleSnippet({ className }: { className?: string }) {
  const { value } = usePreference(motionStyle)
  return <CopyLines lines={[`<html data-motion="${value}">`]} label="the motion style attribute" prompt="" className={className} />
}
