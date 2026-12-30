"use client"

/*
 * One interaction, running in whichever framework is picked. React renders the component itself.
 * The other frameworks load and mount the same builds as the docs previews.
 *
 * Left alone, the card plays itself: a pointer rates, sends, then switches to the next framework and does it
 * again there. A visitor's own pointer over the card makes it step aside; a click or a key inside the card ends
 * the run for good, so a choice they made is never changed under them.
 */

import { CheckIcon, CopyIcon } from "lucide-react"
import dynamic from "next/dynamic"
import * as React from "react"

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { trackCopy } from "@site/lib/track-copy"
import { type UiFramework, uiFrameworks } from "@site/lib/ui-frameworks"

const SLUG = "elastic-feedback"
export const frameworks = uiFrameworks.filter((item) => item.supported)
const ReactBuild = dynamic(() => import("@/interactions/elastic-feedback"), { ssr: false })
const buildOf = (framework: UiFramework) => `/r/interactions/runtime/${framework.slug}/${SLUG}.js`

/* The rating the pointer picks in each framework (Awful 0 … Great 4), so the fruit shows a new mood each time. */
const RATE: Record<string, number> = { react: 4, vue: 1, svelte: 3, solid: 0, web: 2 }

export function FrameworkPicker({ value, onChange, compact }: { value: UiFramework; onChange: (framework: UiFramework) => void; compact?: boolean }) {
  return (
    <SegmentedControl
      aria-label="Framework"
      value={value.slug}
      onValueChange={(slug) => {
        const next = frameworks.find((item) => item.slug === slug)
        if (next) onChange(next)
      }}
      className={compact ? "lp-reel-frameworks" : "lp-fw-pick"}
    >
      {frameworks.map((item) => (
        <SegmentedControlItem key={item.slug} value={item.slug} aria-label={item.name} title={item.name}>
          <svg viewBox={item.viewBox} aria-hidden="true" className="size-3.5 fill-current">
            {item.paths.map((d) => <path key={d.slice(0, 24)} d={d} />)}
          </svg>
          {!compact && <span className="lp-fw-label">{item.name}</span>}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

/* The short CLI form keeps the full command visible, including the name of the current stop. */
export function InstallCommand({ framework, slug, title }: { framework: UiFramework; slug: string; title?: string }) {
  const command = `npx keyframery add ${slug} --${framework.slug}`
  const label = title ? `the install command for ${title}` : `the ${framework.name} install command`
  const [lastCopy, setLastCopy] = React.useState("")
  const copied = lastCopy === command
  React.useEffect(() => {
    if (!lastCopy) return
    const timer = window.setTimeout(() => setLastCopy(""), 1800)
    return () => window.clearTimeout(timer)
  }, [lastCopy])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      trackCopy("install_copy", "install-command")
      setLastCopy(command)
    } catch {
      setLastCopy("")
    }
  }

  return (
    <>
      <code title={command}>{command}</code>
      <button type="button" onClick={copy} className="lp-reel-copy" aria-label={`Copy ${label}`}>
        {copied ? <CheckIcon aria-hidden className="size-3.5" /> : <CopyIcon aria-hidden className="size-3.5" />}
        <span className="grid">
          <span className={copied ? "invisible col-start-1 row-start-1" : "col-start-1 row-start-1"}>Copy</span>
          <span className={copied ? "col-start-1 row-start-1" : "invisible col-start-1 row-start-1"}>Copied</span>
        </span>
      </button>
      <span role="status" className="sr-only">{copied ? `Copied ${label}` : ""}</span>
    </>
  )
}

function Mounted({ framework }: { framework: UiFramework }) {
  const host = React.useRef<HTMLDivElement>(null)
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    const node = host.current
    if (!node) return
    let dispose: (() => void) | undefined
    let stopped = false
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ buildOf(framework))
      .then((module) => {
        if (!stopped) dispose = module.mount(node)
      })
      .catch(() => {
        if (!stopped) setFailed(true)
      })
    return () => {
      stopped = true
      dispose?.()
    }
  }, [framework])
  return (
    <>
      <link rel="stylesheet" href={`/r/interactions/styles/${SLUG}.css`} precedence="interactions" />
      {failed && <p role="alert" className="p-6 text-center text-[14px] text-neutral-600">This build could not load. Choose another framework.</p>}
      <div ref={host} className="w-full" />
    </>
  )
}

export function FrameworkStage() {
  const box = React.useRef<HTMLDivElement>(null)
  const cursor = React.useRef<HTMLDivElement>(null)
  const say = React.useRef<HTMLSpanElement>(null)
  const [near, setNear] = React.useState(false)
  const [inView, setInView] = React.useState(false)
  const [framework, setFramework] = React.useState(frameworks[0])
  /* `auto`: nobody has used the card yet. `over`: a visitor's pointer is on it right now. */
  const [auto, setAuto] = React.useState(true)
  const [over, setOver] = React.useState(false)

  /* Nothing loads until the section is close, and nothing plays until half the card is on screen. */
  React.useEffect(() => {
    const card = box.current
    if (!card) return
    const close = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true)
        close.disconnect()
      }
    }, { rootMargin: "500px 0px" })
    const seen = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.5), { threshold: [0, 0.5] })
    close.observe(card)
    seen.observe(card)
    return () => {
      close.disconnect()
      seen.disconnect()
    }
  }, [])

  /* The run. It reads the framework from a ref, so switching does not restart it and the pointer keeps moving. */
  const current = React.useRef(framework)
  const begun = React.useRef("")
  React.useEffect(() => {
    current.current = framework
  }, [framework])
  const playing = auto && inView && !over
  React.useEffect(() => {
    if (!playing || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const card = box.current
    const arrow = cursor.current
    if (!card || !arrow) return
    let alive = true
    const timers: number[] = []
    const sleep = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)))

    let here = { x: card.clientWidth * 0.84, y: card.clientHeight * 0.78 }
    const place = (to: { x: number; y: number }, ms: number) => {
      arrow.style.transitionDuration = `${ms}ms, 220ms`
      arrow.style.transform = `translate3d(${to.x.toFixed(1)}px, ${to.y.toFixed(1)}px, 0)`
      here = to
    }
    /* The arrow lands low and right of centre, where it does not sit on the word it is pressing. Travel time
       follows the distance, so short hops are quick and long ones never rush. */
    const moveTo = async (el: Element, label: string) => {
      const frame = card.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const to = { x: r.left + r.width * 0.66 - frame.left, y: r.top + r.height * 0.72 - frame.top }
      const ms = Math.round(Math.min(820, Math.max(380, 240 + Math.hypot(to.x - here.x, to.y - here.y) * 1.15)))
      if (say.current) say.current.textContent = label
      arrow.toggleAttribute("data-flip", to.x > frame.width * 0.6)
      place(to, ms)
      arrow.dataset.on = ""
      await sleep(ms + 90)
    }
    const press = async () => {
      arrow.dataset.down = ""
      await sleep(130)
      delete arrow.dataset.down
    }
    /* The build for the framework on show, once it has drawn its five ratings. */
    const ready = async () => {
      for (let i = 0; i < 140 && alive; i++) {
        const stage = card.querySelector<HTMLElement>(".lp-fw-stage")
        if (stage && stage.querySelectorAll(".ef-rating").length === 5 && stage.querySelector(".ef-action")) return stage
        await sleep(50)
      }
      return null
    }

    const run = async () => {
      place(here, 0)
      await sleep(700)
      while (alive) {
        const selected = current.current
        const next = frameworks[(frameworks.indexOf(selected) + 1) % frameworks.length]
        const stage = await ready()
        if (!alive) return
        /* Coming back after a pause that cut a turn short, go on to the next framework: this one is half used. */
        if (stage && begun.current !== selected.slug) {
          /* Fetch the next build now, so the switch is not left waiting on the network. */
          if (next.slug !== "react") void import(/* webpackIgnore: true */ /* turbopackIgnore: true */ buildOf(next)).catch(() => {})
          await sleep(520)
          if (!alive) return
          const rating = stage.querySelectorAll<HTMLElement>(".ef-rating")[RATE[selected.slug] ?? 4]
          await moveTo(rating, "Rate it")
          if (!alive) return
          await press()
          rating.click()
          begun.current = selected.slug
          await sleep(1350)
          if (!alive) return
          const send = stage.querySelector<HTMLElement>(".ef-action")
          if (send) {
            await moveTo(send, "Send feedback")
            if (!alive) return
            await press()
            send.click()
            await sleep(2100)
          }
        } else if (!stage) {
          await sleep(1800)
        }
        if (!alive) return
        const tab = card.querySelectorAll<HTMLElement>('.lp-fw-pick [data-slot="segmented-control-item"]')[frameworks.indexOf(next)]
        if (tab) {
          await moveTo(tab, card.clientWidth < 500 ? next.name : `Switch to ${next.name}`)
          if (!alive) return
          await press()
        }
        current.current = next
        setFramework(next)
        await sleep(620)
      }
    }
    void run()
    return () => {
      alive = false
      timers.forEach((t) => window.clearTimeout(t))
      delete arrow.dataset.on
      delete arrow.dataset.down
    }
  }, [playing])

  /* A visitor who moves their own pointer over the card takes it over; a pointer only resting there while the
     page scrolls does not count. The run picks up again a moment after they leave, unless they used the card. */
  const leave = React.useRef(0)
  const first = React.useRef<{ x: number; y: number } | null>(null)
  const overCard = (event: React.PointerEvent) => {
    if (!auto || over || event.pointerType === "touch") return
    if (!first.current) {
      first.current = { x: event.clientX, y: event.clientY }
      return
    }
    if (Math.hypot(event.clientX - first.current.x, event.clientY - first.current.y) < 8) return
    window.clearTimeout(leave.current)
    setOver(true)
  }
  const offCard = () => {
    first.current = null
    window.clearTimeout(leave.current)
    if (over) leave.current = window.setTimeout(() => setOver(false), 2400)
  }
  React.useEffect(() => () => window.clearTimeout(leave.current), [])
  /* The pointer's own clicks are scripted, so they are not trusted events and never end the run. */
  const used = (event: React.SyntheticEvent) => {
    if (event.nativeEvent.isTrusted) setAuto(false)
  }

  return (
    <div
      ref={box}
      className="lp-fw"
      onPointerMove={overCard}
      onPointerEnter={() => window.clearTimeout(leave.current)}
      onPointerLeave={offCard}
      onClickCapture={used}
      onKeyDownCapture={used}
      onFocusCapture={used}
    >
      <div className="lp-fw-bar">
        <FrameworkPicker value={framework} onChange={setFramework} />
        {/* Announced only once a person is choosing: the run would read out a new framework every few seconds. */}
        <p className="lp-fw-note" aria-live={auto ? "off" : "polite"}><span>Running in </span>{framework.name}</p>
      </div>
      <div className="lp-fw-stage lp-daylight kf-day">
        {near && (framework.slug === "react" ? <ReactBuild /> : <Mounted key={framework.slug} framework={framework} />)}
      </div>
      <div className="lp-fw-install">
        <InstallCommand framework={framework} slug={SLUG} />
      </div>

      {/* The pointer travels in the card's own space, above the picker and the stage. */}
      <div ref={cursor} aria-hidden="true" className="lp-cursor">
        <span className="lp-cursor-ring" />
        <svg viewBox="0 0 24 24" width="24" height="24" className="lp-cursor-arrow">
          <path d="M5.2 2.6 19.6 12l-6.5 1.2-3 6Z" fill="#0b0b0c" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span ref={say} className="lp-cursor-say" />
      </div>
    </div>
  )
}
