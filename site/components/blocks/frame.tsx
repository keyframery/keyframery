"use client"

import { useTheme } from "fumadocs-ui/provider/base"
import { useEffect, useRef, useState } from "react"
import type { Block } from "@site/lib/blocks"

// Keep desktop compositions intact in the index. Detail views use their actual container width.
const widths: Record<Block["slug"], number> = {
  waitlist: 1080,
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
  const [scale, setScale] = useState(0)
  const width = widths[block.slug]
  useEffect(() => {
    const frame = ref.current!
    const container = frame.parentElement!
    function resize(value: number) {
      if (value <= 0 || !Number.isFinite(value)) return
      setHeight(value)
      setScale(Math.min(container.clientWidth / width, container.clientHeight / value) * .89)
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
  }, [width])

  return (
    <iframe ref={ref} title={block.title} src={"/r/blocks/preview.html?slug=" + block.slug + "&theme=" + theme}
      loading="lazy" tabIndex={-1}
      aria-hidden
      style={{
        width, height: height || 440,
        transform: "translate(-50%, -50%) scale(" + scale + ")",
      }} />
  )
}
