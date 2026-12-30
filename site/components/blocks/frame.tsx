"use client"

import { useTheme } from "fumadocs-ui/provider/base"
import { useEffect, useRef, useState } from "react"
import type { Block } from "@site/lib/blocks"

// Keep desktop compositions intact in the index. Detail views use their actual container width.
const widths: Record<Block["slug"], number> = {
  "in-common": 1200,
  "photo-brief": 980,
  waitlist: 1080,
}
// What a card is about. The preview is framed around these parts instead of the whole section.
const focus: Record<Block["slug"], string> = {
  "in-common": ".ic-title, .ic-list",
  "photo-brief": ".pb-heading h2, .pb-print",
  waitlist: "h2, .wl-ticket",
}

export function useBlockTheme() {
  const { resolvedTheme } = useTheme()
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return ready && resolvedTheme === "dark" ? "dark" : "light"
}

export function BlockFrame({ block, theme }: {
  block: Block
  theme: string
}) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(0)
  const [view, setView] = useState({ scale: 0, x: 0, y: 0 })
  const width = widths[block.slug]
  useEffect(() => {
    const frame = ref.current!
    const container = frame.parentElement!
    function resize(value: number) {
      if (value <= 0 || !Number.isFinite(value)) return
      const parts = [...frame.contentDocument?.querySelectorAll(focus[block.slug]) ?? []].map(el => el.getBoundingClientRect())
      const left = Math.min(...parts.map(r => r.left)), right = Math.max(...parts.map(r => r.right))
      const top = Math.min(...parts.map(r => r.top)), bottom = Math.max(...parts.map(r => r.bottom))
      if (!(right > left)) return
      const scale = Math.min(container.clientWidth / (right - left), container.clientHeight / (bottom - top)) * (block.slug === "in-common" ? .97 : .9)
      setHeight(value)
      setView({ scale, x: (width - left - right) / 2 * scale, y: (value - top - bottom) / 2 * scale })
    }
    function measure() {
      const main = frame.contentDocument?.querySelector("main")
      if (main) resize(Math.ceil(main.getBoundingClientRect().height))
    }
    function message(e: MessageEvent) {
      if (e.source === frame.contentWindow && e.origin === location.origin && e.data?.type === "kf-block-height") resize(e.data.height)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    frame.addEventListener("load", measure)
    window.addEventListener("message", message)
    measure()
    return () => {
      observer.disconnect()
      frame.removeEventListener("load", measure)
      window.removeEventListener("message", message)
    }
  }, [width, block.slug])

  return (
    <iframe ref={ref} title={block.title} src={"/r/blocks/preview.html?slug=" + block.slug + "&theme=" + theme}
      loading="lazy" tabIndex={-1}
      aria-hidden
      style={{
        width, height: height || 440,
        transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px)) scale(${view.scale})`,
      }} />
  )
}
