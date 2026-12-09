"use client"

import type { StateOf } from "@ui-sdk/core"
import { type PartProps, type PrimitiveHandle, usePart, usePrimitive } from "@ui-sdk/react/primitive"
import * as React from "react"

import { guitar, type GuitarOptions, type GuitarState } from "@/components/core/guitar"

const GuitarContext = React.createContext<PrimitiveHandle<typeof guitar> | null>(null)

function useGuitarHandle() {
  const handle = React.useContext(GuitarContext)
  if (!handle) throw new Error("Guitar parts must be inside <Guitar>")
  return handle
}

/** The guitar's methods: setTuning, strum, playSong and the rest. */
export function useGuitar() {
  return useGuitarHandle().api
}

/** The guitar's state, or one slice of it. */
export function useGuitarState<T = GuitarState>(select: (state: GuitarState) => T = (state => state as unknown as T)): T {
  const { instance } = useGuitarHandle()
  const read = React.useCallback(() => select(instance.get()), [instance, select])
  const cache = React.useRef<{ state: GuitarState; value: T } | null>(null)
  const snapshot = React.useCallback(() => {
    const state = instance.get()
    if (cache.current?.state === state) return cache.current.value
    const value = read()
    cache.current = { state, value }
    return value
  }, [instance, read])
  return React.useSyncExternalStore(instance.subscribe, snapshot, snapshot)
}

export type GuitarRootProps = GuitarOptions & Omit<PartProps<"section", StateOf<typeof guitar, "root">>, keyof GuitarOptions>

export function Guitar({ label, sampleBase, defaultInstrument, defaultTuning, ...props }: GuitarRootProps) {
  const handle = usePrimitive(guitar, { label, sampleBase, defaultInstrument, defaultTuning })
  const root = usePart(handle, "root", {}, props, "section")
  return <GuitarContext.Provider value={handle}>{root}</GuitarContext.Provider>
}

export function GuitarStatus(props: PartProps<"div", StateOf<typeof guitar, "status">>) {
  return usePart(useGuitarHandle(), "status", {}, props, "div")
}

export { guitar }
export type { GuitarOptions, GuitarState }
