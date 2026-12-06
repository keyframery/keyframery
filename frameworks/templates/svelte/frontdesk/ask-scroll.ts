type ScrollPosition = { before: number; after: number; moved: () => void }
type ScrollBy = (options: ScrollToOptions) => void

function nearest(start: number, end: number, viewportStart: number, viewportEnd: number) {
  // A target that spans the viewport is already as visible as it can be.
  if (start <= viewportStart && end >= viewportEnd) return 0
  const fits = end - start <= viewportEnd - viewportStart
  if (start < viewportStart) return fits ? start - viewportStart : end - viewportEnd
  if (end > viewportEnd) return fits ? end - viewportEnd : start - viewportStart
  return 0
}

export function trackAskScroll() {
  const positions = new Map<Element, ScrollPosition>()
  const targets = new WeakMap<Element | Window, Element>()

  function adjustScroll(
    scroller: Element | Window,
    target: Element,
    scroll: (target: Element, options: ScrollToOptions, original: ScrollBy) => void,
  ) {
    const hadTarget = targets.has(scroller)
    targets.set(scroller, target)
    if (hadTarget) return
    const original = Object.getOwnPropertyDescriptor(scroller, "scrollBy")
    const scrollBy = scroller.scrollBy.bind(scroller)
    scroller.scrollBy = (options?: ScrollToOptions | number, y?: number) => {
      if (typeof options === "number") return scrollBy(options, y ?? 0)
      if (options?.behavior !== "instant") return scrollBy(options)
      scroll(targets.get(scroller)!, options, scrollBy)
    }
    queueMicrotask(() => {
      targets.delete(scroller)
      if (original) Object.defineProperty(scroller, "scrollBy", original)
      else Reflect.deleteProperty(scroller, "scrollBy")
    })
  }

  function watch(scroller: Element, before: number, after: number) {
    const position = positions.get(scroller)
    if (before === after) return
    if (position) {
      position.after = after
      return
    }
    const moved = () => {
      const current = positions.get(scroller)
      if (current && scroller.scrollLeft !== current.after) {
        positions.delete(scroller)
        scroller.removeEventListener("scroll", moved)
      }
    }
    positions.set(scroller, { before, after, moved })
    scroller.addEventListener("scroll", moved, { passive: true })
  }

  return {
    target(target: Element) {
      // Agent Pointer measures and scrolls synchronously after resolveTarget. Translate its
      // centering request on these ancestors only, then give them their original methods back.
      for (let scroller = target.parentElement; scroller; scroller = scroller.parentElement) {
        const style = getComputedStyle(scroller)
        const horizontal = /^(auto|scroll)$/.test(style.overflowX) && scroller.scrollWidth > scroller.clientWidth
        const vertical = /^(auto|scroll)$/.test(style.overflowY) && scroller.scrollHeight > scroller.clientHeight
        if (!horizontal && !vertical) continue
        const element = scroller
        adjustScroll(element, target, (target, options, scrollBy) => {
          const rect = target.getBoundingClientRect()
          const frame = element.getBoundingClientRect()
          // Leave other synchronous scrolls alone, including a popup's own focus and layout.
          const centered = (start: number, end: number, frameStart: number, size: number) =>
            start - frameStart - (size - (end - start)) / 2
          if ((options.left && options.left !== centered(rect.left, rect.right, frame.left, element.clientWidth)) ||
            (options.top && options.top !== centered(rect.top, rect.bottom, frame.top, element.clientHeight))) {
            return scrollBy(options)
          }
          const x = frame.left + element.clientLeft
          const topEdge = frame.top + element.clientTop
          const left = horizontal ? nearest(rect.left, rect.right, x, x + element.clientWidth) : 0
          const top = vertical ? nearest(rect.top, rect.bottom, topEdge, topEdge + element.clientHeight) : 0
          // If the person moved this scroller, the next reveal starts from their position.
          positions.get(element)?.moved()
          const before = element.scrollLeft
          if (left || top) scrollBy({ left, top, behavior: "instant" })
          watch(element, before, element.scrollLeft)
        })
      }
      const win = target.ownerDocument.defaultView
      if (win) adjustScroll(win, target, (target, options, scrollBy) => {
        const { top, bottom, height } = target.getBoundingClientRect()
        if (options.left !== undefined || options.top !== top - (win.innerHeight - height) / 2) {
          return scrollBy(options)
        }
        const delta = nearest(top, bottom, 0, win.innerHeight - 36)
        if (delta) scrollBy({ top: delta, behavior: "instant" })
      })
    },
    restore() {
      for (const [element, { before, after, moved }] of positions) {
        element.removeEventListener("scroll", moved)
        if (element.isConnected && element.scrollLeft === after) {
          element.scrollTo({ left: before, behavior: "instant" })
        }
      }
      positions.clear()
    },
  }
}
