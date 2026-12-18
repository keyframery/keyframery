"use client"

/*
 * The Ask film: a request typed on a phone, and an AI agent carrying it out in the Backroom admin. It was
 * recorded from the real template running its own recorded example, with the Ask panel drawn as a phone.
 * It plays while it is on screen, holds on the result, and starts again. Under reduced motion it waits to
 * be played.
 */

import { Pause, Play } from "lucide-react"
import * as React from "react"

export function AskFilm({ children }: { children: React.ReactNode }) {
  const video = React.useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = React.useState(false)
  const [dim, setDim] = React.useState(false)
  const stopped = React.useRef(false) // the visitor paused it, so scrolling must not start it again

  React.useEffect(() => {
    const el = video.current
    if (!el) return
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    let again = 0
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!reduced && !stopped.current) void el.play().catch(() => {})
      } else el.pause()
    }, { threshold: 0.45 })
    io.observe(el)
    /* At the end: hold on the result, dip to black, and begin again. */
    const ended = () => {
      again = window.setTimeout(() => {
        setDim(true)
        again = window.setTimeout(() => {
          el.currentTime = 0
          void el.play().catch(() => {})
          setDim(false)
        }, 320)
      }, 1800)
    }
    const on = () => setPlaying(true)
    const off = () => setPlaying(false)
    el.addEventListener("ended", ended)
    el.addEventListener("play", on)
    el.addEventListener("pause", off)
    return () => {
      io.disconnect()
      window.clearTimeout(again)
      el.removeEventListener("ended", ended)
      el.removeEventListener("play", on)
      el.removeEventListener("pause", off)
    }
  }, [])

  const toggle = () => {
    const el = video.current
    if (!el) return
    if (el.paused) {
      stopped.current = false
      if (el.ended) el.currentTime = 0
      void el.play().catch(() => {})
    } else {
      stopped.current = true
      el.pause()
    }
  }

  return (
    <figure>
      <div className="lp-film">
        <video
          ref={video}
          className="lp-film-video"
          data-dim={dim ? "" : undefined}
          src="/landing/ask-backroom.mp4?v=2"
          poster="/landing/ask-backroom.webp?v=2"
          width={2240}
          height={1260}
          muted
          playsInline
          preload="none"
          aria-label="A request is typed on a phone: receive 12 Pebble shore frames. An agent's pointer crosses to the Backroom admin, opens Inventory, finds the print and fills in the stock change. The phone asks for an OK, and after a tap the stock is updated."
        />
      </div>
      <figcaption className="mt-3 flex items-start justify-between gap-5">
        <p className="max-w-[78ch] text-[13.5px] leading-relaxed lp-muted">{children}</p>
        <button type="button" onClick={toggle} className="lp-film-key" aria-label={playing ? "Pause the film" : "Play the film"}>
          {playing ? <Pause aria-hidden className="size-3.5" /> : <Play aria-hidden className="size-3.5" />}
        </button>
      </figcaption>
    </figure>
  )
}
