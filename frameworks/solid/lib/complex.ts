import { createMemo, createSignal, onCleanup } from "solid-js"

export type RefObject<T> = { current: T }
export function cell<T>(current: T): RefObject<T> { return { current } }

/* Keep a live view of the SDK snapshot, disposing the subscription with the owning part. */
export function observe<T extends object>(subscribe: (fn: () => void) => () => void, read: () => T) {
  const [state, setState] = createSignal(read)
  onCleanup(subscribe(() => setState(() => read())))
  return new Proxy({} as T, { get: (_, key) => Reflect.get(state(), key) })
}

export function derive<T extends object>(read: () => T): T {
  const current = createMemo(read)
  return new Proxy({} as T, { get: (_, key) => Reflect.get(current(), key) })
}
