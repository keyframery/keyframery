import { getContext, setContext, type Snippet } from "svelte"
import { cn, type ClassValue } from "./utils"

export { default as KeyframeryProvider } from "./keyframery-provider.svelte"
export { default as MotionSpeed } from "./motion-speed.svelte"

/** How long animations take relative to normal. */
export type Speed = "fast" | "normal" | "slow" | number
export type SpeedProps = { speed?: Speed }
export type MotionStyleName = "subtle" | "springy" | "calm" | "snappy" | "playful"
export type KeyframeryProviderProps = SpeedProps & { motion?: MotionStyleName; children?: Snippet }

/** Keep declared SDK props when replacing a class or another individually forwarded prop. */
export type PartProps<P> = P extends unknown
  ? {
      [K in keyof P as string extends K ? never : number extends K ? never : symbol extends K ? never : K]: P[K]
    } & { [attribute: `data-${string}`]: unknown }
  : never

const presets = { fast: 0.6, normal: 1, slow: 1.4 } as const
const speedKey = Symbol("kf-speed")

export function speedValue(speed: Speed | undefined): number | undefined {
  return speed === undefined || typeof speed === "number" ? speed : presets[speed]
}

export function useInheritedSpeed(): () => number | undefined {
  return getContext<(() => number | undefined) | undefined>(speedKey) ?? (() => undefined)
}

/** Provide a reactive speed to descendants, including popups moved to another container. */
export function useSpeed(speed: () => Speed | undefined): () => number | undefined {
  const parent = useInheritedSpeed()
  return setContext(speedKey, () => speedValue(speed()) ?? parent())
}

/** Svelte styles are strings. Append the user's declarations so they keep precedence. */
export function withSpeedStyle(style: string | null | undefined, speed: number | undefined) {
  return speed === undefined ? style ?? undefined : `--kf-speed: ${speed};${style ?? ""}`
}

export function mergeClass<S>(base: string, className: ClassValue | ((state: S) => ClassValue)) {
  return typeof className === "function" ? (state: S) => cn(base, className(state)) : cn(base, className)
}
