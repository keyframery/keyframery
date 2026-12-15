"use client"

import { ArrowRight, Pause, Play } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { interactions, interactionPath, numberOf } from "@site/lib/interactions"
import "./gallery.css"

export function InteractionGrid() {
  const grid = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setPlaying(!preference.matches)
    update()
    preference.addEventListener("change", update)
    return () => preference.removeEventListener("change", update)
  }, [])

  // Animate one visible example at a time. A hovered or focused link gets
  // the next turn immediately. Unseen clips never need to be downloaded.
  useEffect(() => {
    if (!playing || !grid.current || typeof IntersectionObserver === "undefined") return
    const links = [...grid.current.querySelectorAll<HTMLAnchorElement>(".ig-study")]
    const visible = new Set<HTMLAnchorElement>()
    let current: HTMLVideoElement | undefined
    let preferred: HTMLAnchorElement | undefined
    let position = -1
    const controller = new AbortController()
    const { signal } = controller
    function pause() {
      if (!current) return
      current.pause()
      current.removeAttribute("data-playing")
      current = undefined
    }
    function next() {
      if (document.hidden || !visible.size || signal.aborted) return pause()
      const candidates = links.filter((link) => visible.has(link))
      const selected = preferred && visible.has(preferred) ? preferred :
        candidates.find((link) => links.indexOf(link) > position) ?? candidates[0]
      const video = selected.querySelector("video")!
      if (video !== current) pause()
      current = video
      position = links.indexOf(selected)
      if (!video.hasAttribute("src")) video.src = video.dataset.clip!
      video.muted = true
      video.currentTime = 0
      video.play().catch(() => {
        if (current === video && video.paused && !signal.aborted) pause()
      })
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const link = entry.target as HTMLAnchorElement
        if (entry.intersectionRatio >= .45) visible.add(link)
        else visible.delete(link)
      }
      if (!current || !visible.has(links[position])) next()
    }, { threshold: [.45] })
    for (const link of links) {
      const video = link.querySelector("video")!
      const select = () => {
        preferred = link
        if (current !== video) next()
      }
      const release = () => { if (preferred === link) preferred = undefined }
      link.addEventListener("mouseenter", select, { signal })
      link.addEventListener("mouseleave", release, { signal })
      link.addEventListener("focus", select, { signal })
      link.addEventListener("blur", release, { signal })
      video.addEventListener("playing", () => {
        if (video === current) video.setAttribute("data-playing", "")
      }, { signal })
      video.addEventListener("ended", next, { signal })
      observer.observe(link)
    }
    document.addEventListener("visibilitychange", next, { signal })
    return () => {
      controller.abort()
      observer.disconnect()
      pause()
    }
  }, [playing])

  return (
    <div className="kf-interaction-grid not-prose">
      <div className="ig-intro">
        <Link className="ig-start" href={interactionPath(interactions[0].slug)}>Start with 01 <ArrowRight size={15} aria-hidden /></Link>
        <Button size="sm" variant="ghost" onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? "Pause previews" : "Play previews"}
        </Button>
      </div>
      <div className="ig-cards" ref={grid}>
        {interactions.map(({ slug, title, caption }, i) => (
          <Link key={slug} className="ig-study" href={interactionPath(slug)} prefetch={false}>
            <div className="ig-frame">
              <img src={"/interactions/" + slug + ".webp"} alt="" loading={i < 4 ? "eager" : "lazy"} width="800" height="500" />
              <video data-clip={"/interactions/" + slug + ".mp4"} muted playsInline preload="none" aria-hidden="true" />
            </div>
            <div className="ig-label">
              <small>{numberOf(i)}</small>
              <div><strong>{title}</strong><span>{caption}</span></div>
              <ArrowRight size={16} aria-hidden />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
