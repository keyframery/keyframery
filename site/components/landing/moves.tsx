"use client"

/*
 * The nine moves, one at a time. The row of names is Keyframery's own Tabs, so choosing a move shows the first
 * one (the key stretching across) before the stage does. The stage holds the real component, playing by itself.
 * It steps to the next move while nobody has touched it, and stops for good at the first choice.
 */

import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/ui/tabs"

import { Scene } from "./scenes"

export type Move = { slug: string; component: string; move: string; title: string; body: string }

const HOLD = 8000

export function MovesExplorer({ moves }: { moves: Move[] }) {
  const root = React.useRef<HTMLDivElement>(null)
  const [value, setValue] = React.useState(moves[0].move)
  const [auto, setAuto] = React.useState(true)
  const [inView, setInView] = React.useState(false)
  const [over, setOver] = React.useState(false)

  React.useEffect(() => {
    if (!root.current) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.5 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    if (!auto || !inView || over) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setTimeout(() => {
      setValue((now) => moves[(moves.findIndex((item) => item.move === now) + 1) % moves.length].move)
    }, HOLD)
    return () => window.clearTimeout(timer)
  }, [auto, inView, over, value, moves])

  return (
    <div
      ref={root}
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
      onPointerDown={() => setAuto(false)}
      onKeyDown={() => setAuto(false)}
    >
      <Tabs
        value={value}
        onValueChange={(next) => {
          setAuto(false)
          setValue(next as string)
        }}
        className="lp-moves"
      >
        <div className="lp-moves-rail">
          <TabsList aria-label="The nine moves">
            {moves.map((item) => (
              <TabsTab key={item.move} value={item.move}>
                {item.move}
              </TabsTab>
            ))}
          </TabsList>
        </div>
        <TabsPanels className="mt-5">
          {moves.map((item) => (
            <TabsPanel key={item.move} value={item.move} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10">
              <div className="lp-pane lp-daylight kf-day">
                <div className="lp-moves-scene">
                  <Scene slug={item.slug} className="h-[330px] sm:h-[360px]" pad={24} />
                </div>
              </div>
              <div className="flex min-w-0 flex-col lg:py-3">
                <h3 className="lp-display text-[24px] leading-[1.15] text-balance md:text-[28px]">{item.title}</h3>
                <p className="mt-3 text-[15.5px] leading-relaxed text-pretty lp-muted">{item.body}</p>
                <p className="mt-6 text-[14px] lp-muted lg:mt-auto">
                  Playing now:{" "}
                  <Link prefetch={false} href={`/docs/components/${item.slug}`} className="lp-link inline-flex items-center gap-1">
                    {item.component}
                    <ArrowUpRight aria-hidden className="size-3.5" />
                  </Link>
                </p>
              </div>
            </TabsPanel>
          ))}
        </TabsPanels>
      </Tabs>
    </div>
  )
}
