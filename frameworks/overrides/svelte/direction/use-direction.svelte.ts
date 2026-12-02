import { type Dir, directionOf, watchDirection } from "$lib/components/keyframery/core/direction-core"

/** Keeps the reading direction of the given element, or of the document, current. */
export function useDirection(target?: () => Element | null | undefined) {
  let current = $state<Dir>("ltr")

  $effect(() => {
    const element = target?.() ?? document.documentElement
    current = directionOf(element)
    return watchDirection(element, (next) => (current = next))
  })

  return () => current
}
