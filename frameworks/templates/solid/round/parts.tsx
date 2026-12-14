import { createContext, createSignal, onSettled, Repeat, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"
/* Small shared pieces of the Round landing page: money that rolls, a face, and the three page
   behaviours (reveal on scroll, sheets that stack, things that start when they come into view). */


import { currencies, type CurrencyId, type Person } from "./data"

/* ---------------------------------------------------------------- currency */

export const CurrencyProvider = createContext<() => CurrencyId>()
export const useCurrency = () => useContext(CurrencyProvider)

/** A dollar amount in the chosen currency. Formatted by hand so the server and the browser always agree. */
export function formatMoney(usd: number, id: CurrencyId, whole = false) {
  const { symbol, rate, digits } = currencies[id]
  const [int, fraction] = Math.max(0, usd * rate).toFixed(whole ? 0 : digits).split(".")
  return symbol + int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (fraction ? `.${fraction}` : "")
}

/* ---------------------------------------------------------------- rolling figures */

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]

/** Text whose digits roll to their new value. Columns are keyed from the right, so the units stay the units when a figure grows. */
export function Roll(props: { value: string; class?: string }) {
  return (
    <span class={props.class ? `rnd-roll ${props.class}` : "rnd-roll"}>
      <span class="rnd-sr">{props.value}</span>
      <span aria-hidden="true" class="rnd-roll-row">
        <Repeat count={props.value.length}>
          {i => /\d/.test(props.value[i]) ? (
            <span class="rnd-roll-digit" style={{ "--d": props.value[i] }}>
              <span class="rnd-roll-strip">{DIGITS.map(digit => <span>{digit}</span>)}</span>
            </span>
          ) : <span class="rnd-roll-char">{props.value[i]}</span>}
        </Repeat>
      </span>
    </span>
  )
}

export function Money(props: { usd: number; whole?: boolean; class?: string }) {
  const currency = useCurrency()
  return <Roll value={formatMoney(props.usd, currency(), props.whole)} class={props.class} />
}

/* ---------------------------------------------------------------- faces */

/** A person's photo, or their initial on their own colour. `onSlice` is for a face sitting on that person's own slice, where the colours swap. */
export function Face({ who, size, onSlice }: { who: Person; size?: number; onSlice?: boolean }) {
  const style = { "--face": onSlice ? who.ink : who.chip, "--face-ink": onSlice ? who.tone : who.chipInk, ...(size ? { "--face-size": `${size}px` } : null) }
  return (
    <span class="rnd-face" style={style} aria-hidden="true">
      {who.face ? <img src={who.face} alt="" loading="lazy" decoding="async" draggable={false} /> : <span>{who.name[0]}</span>}
    </span>
  )
}

/* ---------------------------------------------------------------- motion */

/** A button that leans toward the pointer and springs back when it leaves. Mouse only. */
export function Magnetic(props: { children: JSX.Element; pull?: number }) {
  return (
    <span style={{ display: "inline-flex", transition: "transform calc(240ms * var(--rnd-t)) var(--rnd-pop)" }}
      onPointerMove={event => {
        if (event.pointerType !== "mouse" || prefersReducedMotion()) return
        const box = event.currentTarget.getBoundingClientRect()
        const lean = motionFlourish(event.currentTarget) * (props.pull ?? 0.3)
        event.currentTarget.style.transform = `translate(${(event.clientX - box.left - box.width / 2) * lean}px, ${(event.clientY - box.top - box.height / 2) * lean}px)`
      }}
      onPointerLeave={event => { event.currentTarget.style.transform = "" }}
    >{props.children}</span>
  )
}

export function useScrollProgress(measure: () => number) {
  const [progress, setProgress] = createSignal(0)
  onSettled(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setProgress(Math.min(1, Math.max(0, measure())))
    }
    const queue = () => { frame ||= requestAnimationFrame(update) }
    update()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    return () => {
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      cancelAnimationFrame(frame)
    }
  })
  return progress
}

/* ---------------------------------------------------------------- page behaviours */

/** True once the element has come into view. It stays true. */
export function useSeen<T extends Element>(threshold = 0.4) {
  let element!: T
  const ref = (node: T) => { element = node }
  const [seen, setSeen] = createSignal(false)
  onSettled(() => {
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold })
    observer.observe(element)
    return () => observer.disconnect()
  })
  return [ref, seen] as const
}

/** The motion style's speed (Calm 1.35, Snappy 0.6…), so timers keep pace with the CSS. */
export function motionSpeed(element: Element | null) {
  if (!element) return 1
  return parseFloat(getComputedStyle(element).getPropertyValue("--kf-speed")) || 1
}

/** How much decoration the motion style wants (Subtle 0, Calm 0.6, Playful 1.35): travel, blur, bounce, lean. */
export function motionFlourish(element: Element | null) {
  if (!element) return 1
  const value = parseFloat(getComputedStyle(element).getPropertyValue("--kf-flourish"))
  return Number.isFinite(value) ? value : 1
}

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Two things for the whole page, on one root element:
 * - anything marked data-reveal="" arrives when it scrolls into view;
 * - each .rnd-sheet sticks while the next one slides over it, and --cover (0 to 1) says how far that has gone.
 * Content is fully visible until this runs, so nothing depends on it to be readable.
 */
export function usePage(root: () => HTMLElement) {
  onSettled(() => {
    const page = root()
    if (!page) return
    page.dataset.ready = ""

    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.in = ""
          seen.unobserve(entry.target)
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    )
    page.querySelectorAll("[data-reveal]").forEach((element) => seen.observe(element))

    const sheets = [...page.querySelectorAll<HTMLElement>(".rnd-sheet")]
    let frame = 0
    const measure = () => {
      frame = 0
      const height = window.innerHeight
      sheets.forEach((sheet, index) => {
        // A sheet taller than the screen sticks once its last line is on screen.
        sheet.style.setProperty("--stick", `${Math.min(0, height - sheet.offsetHeight)}px`)
        const next = sheets[index + 1]
        const cover = next ? Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / height)) : 0
        sheet.style.setProperty("--cover", cover.toFixed(3))
        sheet.toggleAttribute("data-under", cover > 0)
      })
    }
    const queue = () => (frame ||= requestAnimationFrame(measure))
    measure()
    window.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    const resized = new ResizeObserver(queue)
    sheets.forEach((sheet) => resized.observe(sheet))

    return () => {
      seen.disconnect()
      resized.disconnect()
      window.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      cancelAnimationFrame(frame)
      delete page.dataset.ready
    }
  })
}
