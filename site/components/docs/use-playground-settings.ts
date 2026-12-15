"use client"

import { useEffect, useLayoutEffect, useMemo, useState } from "react"

import { type Controls, type ControlValues, defaultValues } from "@/lib/controls"
import { previewPreferencesKey, readPreviewPreferences, writePreviewPreferences } from "@site/lib/preview-preferences"

export function usePlaygroundSettings(slug: string, controls: Controls | undefined, ready = true) {
  const [changed, setChanged] = useState<ControlValues>({})
  const [speed, setSpeed] = useState(1)
  const [restored, setRestored] = useState(false)
  useLayoutEffect(() => {
    if (!ready) return
    try {
      const saved = readPreviewPreferences(localStorage.getItem(previewPreferencesKey(slug)), controls)
      setChanged(saved.values)
      setSpeed(saved.speed)
    } catch { /* Storage may be unavailable. Live settings still work. */ }
    setRestored(true)
  }, [ready, controls, slug])
  useEffect(() => {
    if (!restored || !ready) return
    try {
      const key = previewPreferencesKey(slug)
      const saved = writePreviewPreferences(changed, controls, speed)
      if (saved === null) localStorage.removeItem(key)
      else localStorage.setItem(key, saved)
    } catch { /* Keep customization usable when browser storage is disabled or full. */ }
  }, [changed, controls, ready, restored, slug, speed])
  const values = useMemo(() => ({ ...defaultValues(controls), ...changed }), [controls, changed])
  const customized = speed !== 1 || Object.entries(controls ?? {}).some(([name, control]) => values[name] !== control.default)
  return { values, setChanged, speed, setSpeed, customized }
}
