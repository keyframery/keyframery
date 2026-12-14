import { createContext, createEffect, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

export type SpeedValue = "fast" | "normal" | "slow" | number
export type SpeedProps = { speed?: SpeedValue }
const speeds = { fast: 0.6, normal: 1, slow: 1.4 }
const SpeedContext = createContext<() => number | undefined>(() => undefined)

function multiplier(speed?: SpeedValue) {
  return typeof speed === "string" ? speeds[speed] : speed
}

export function Speed(props: SpeedProps & { children?: JSX.Element }) {
  const inherited = useContext(SpeedContext)
  const value = () => multiplier(props.speed) ?? inherited()
  return <SpeedContext value={value}>
    {props.speed == null ? props.children : <span data-slot="speed" style={{ display: "contents", "--kf-speed": value() }}>{props.children}</span>}
  </SpeedContext>
}

export type MotionStyleName = "subtle" | "calm" | "springy" | "snappy" | "playful"

export function KeyframeryProvider(props: SpeedProps & { motion?: MotionStyleName; children?: JSX.Element }) {
  createEffect(() => ({ motion: props.motion, speed: multiplier(props.speed) }), ({ motion, speed }) => {
    const html = document.documentElement
    const previous = html.getAttribute("data-motion")
    const value = html.style.getPropertyValue("--kf-speed")
    const priority = html.style.getPropertyPriority("--kf-speed")
    if (motion) html.dataset.motion = motion
    if (speed !== undefined) html.style.setProperty("--kf-speed", String(speed))
    return () => {
      if (motion && previous === null) html.removeAttribute("data-motion")
      else if (motion && previous) html.dataset.motion = previous
      if (speed !== undefined) html.style.setProperty("--kf-speed", value, priority)
    }
  })
  return props.children
}

export function useSpeedStyle<S>(style: Style | ((state: S) => Style | undefined) | undefined, speed?: SpeedValue) {
  const inherited = useContext(SpeedContext)
  const value = multiplier(speed) ?? inherited()
  if (value == null) return style
  return withTheme({ "--kf-speed": value }, style)
}

export function mapChildren<S>(children: JSX.Element | ((state: S) => JSX.Element), render: (content: JSX.Element) => JSX.Element) {
  return typeof children === "function" ? (state: S) => render(children(state)) : render(children)
}

type Style = JSX.CSSProperties | string
export function withTheme<S>(theme: JSX.CSSProperties, style?: Style | ((state: S) => Style | undefined)) {
  const apply = (base?: Style) => typeof base === "string"
    ? Object.entries(theme).map(([key, value]) => `${key}:${value};`).join("") + base
    : { ...theme, ...base }
  return typeof style === "function" ? (state: S) => apply(style(state)) : apply(style)
}
