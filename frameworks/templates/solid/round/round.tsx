import { createSignal, onSettled } from "solid-js"
/* Round: a landing page for a made-up bill-splitting app, built to be operated.
   - The page loads by splitting a bill: a white ring draws, flies into the hero and becomes four slices.
   - The hero ring is live: drag a line, tap a face, change the tip.
   - The scroll stacks full-colour sheets, inks in a statement and drives a screen-wide odometer.
   - One switch in the bar re-prices every figure on the page.
   Controls come from Keyframery's UI SDK components; springs and scroll-linked motion come from the page stylesheet and browser animation APIs.
   Copy, people, bills and prices live in data.ts; colours are the six --rnd-* values in round.css. */


import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { Claim } from "./claim"
import { currencies, nav, type CurrencyId } from "./data"
import { CurrencyProvider, Magnetic, motionSpeed, prefersReducedMotion, usePage } from "./parts"
import { Arrow, Last, Pricing, Talk } from "./rest"
import { SplitRing } from "./ring"
import { Settle } from "./settle"

import "./round.css"

const i = (index: number) => ({ "--i": index })

/** load: the white ring in the middle of the screen. place: it flies to the hero. done: the page is open. */
type Intro = "load" | "place" | "done"

export function Round() {
  let page!: HTMLDivElement
  const [currency, setCurrency] = createSignal<CurrencyId>("usd")
  const [intro, setIntro] = createSignal<Intro>("load")
  const [settled, setSettled] = createSignal(false)
  usePage(() => page)

  onSettled(() => {
    const root = page
    // No loading sequence with reduced motion, or when the page reopens part-way down.
    if (!root || prefersReducedMotion() || window.scrollY > 40) {
      setIntro("done")
      setSettled(true)
      return
    }
    const pace = motionSpeed(root)
    const html = document.documentElement
    const previous = html.style.overflow
    html.style.overflow = "hidden"
    const timers = [
      window.setTimeout(() => {
        const ring = root.querySelector<HTMLElement>(".rnd-ring")
        const from = ring?.getBoundingClientRect()
        setIntro("place")
        onSettled(() => {
          if (!ring || !from) return
          const to = ring.getBoundingClientRect()
          const x = from.left + from.width / 2 - (to.left + to.width / 2)
          const y = from.top + from.height / 2 - (to.top + to.height / 2)
          ring.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: "none" }],
            { duration: 1000 * pace, easing: "cubic-bezier(.22,1,.36,1)" })
        })
        html.style.overflow = previous
      }, 1750 * pace),
      window.setTimeout(() => setIntro("done"), 1950 * pace),
      // The staggered arrivals are over: later changes should not wait their turn.
      window.setTimeout(() => setSettled(true), 4400 * pace),
    ]
    return () => {
      timers.forEach(window.clearTimeout)
      html.style.overflow = previous
    }
  })

  return (

      <CurrencyProvider value={currency}>
        <div ref={el => { page = el }} class="rnd" data-intro={intro() === "done" ? undefined : intro()} data-settled={settled() ? "" : undefined}>
          <header class="rnd-nav">
            <a class="rnd-wordmark" href="#top" aria-label="Round, back to the top">
              round
            </a>
            <nav class="rnd-nav-links" aria-label="Sections">
              {nav.map((link) => (
                <a href={link.href}>
                  {link.label}
                </a>
              ))}
            </nav>
            <SegmentedControl class="rnd-nav-money" aria-label="Show prices in" value={currency()} onValueChange={(next) => next && setCurrency(next as CurrencyId)}>
              {(Object.keys(currencies) as CurrencyId[]).map((id) => (
                <SegmentedControlItem value={id} aria-label={currencies[id].label}>
                  {currencies[id].symbol}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <a class="rnd-btn" data-size="sm" href="#pricing">
              Get the app
            </a>
          </header>

          <span id="top" class="rnd-anchor" />
          <span id="split" class="rnd-anchor" />
          <section class="rnd-sheet" data-tone="blue">
            <div class="rnd-sheet-in">
              <div class="rnd-wrap rnd-hero">
                <div class="rnd-hero-copy">
                  <h1 class="rnd-display">
                    <span class="rnd-line">
                      <span>Split it.</span>
                    </span>
                    <span class="rnd-line rnd-soft" style={i(1)}>
                      <span>Stay</span>
                    </span>
                    <span class="rnd-line rnd-soft" style={i(2)}>
                      <span>friends.</span>
                    </span>
                  </h1>
                  <p class="rnd-lede" style={i(2)}>
                    Round divides any bill the way your table actually ate. Drag a slice, tap a friend, and it is settled before the plates are cleared.
                  </p>
                  <div class="rnd-hero-actions" style={i(3)}>
                    <Magnetic>
                      <a class="rnd-btn" href="#pricing">
                        Get the app
                        <Arrow />
                      </a>
                    </Magnetic>
                    <a class="rnd-btn" data-kind="line" href="#claim">
                      See how it splits
                    </a>
                  </div>
                </div>

                <SplitRing />

                <div class="rnd-hero-notes" style={i(5)}>
                  <p>
                    <b>Free for the whole table</b>
                    Only the organiser ever pays
                  </p>
                  <p>
                    <b>iPhone, Android and the browser</b>
                    Friends pay from a link
                  </p>
                  <p>
                    <b>4.9 from 61,000 ratings</b>
                    Mostly from people who hate maths
                  </p>
                </div>
              </div>
            </div>
          </section>

          <span id="claim" class="rnd-anchor" />
          <Claim />
          <Settle />
          <Talk />
          <span id="pricing" class="rnd-anchor" />
          <Pricing />
          <Last />
        </div>
      </CurrencyProvider>

  )
}

export default Round
