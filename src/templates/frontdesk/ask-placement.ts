type Rect = { left: number; top: number; width: number; height: number }
const gap = 12

/** Fit a corner surface entirely to one side of the pointer's target. */
export function placeAsk(viewport: Rect, frame: Rect | null, rtl: boolean, size: {
  width: number; height: number; minWidth: number; minHeight: number
}) {
  const left = viewport.left + gap
  const top = viewport.top + gap
  const right = viewport.left + viewport.width - gap
  const bottom = viewport.top + viewport.height - gap
  const width = Math.min(size.width, right - left)
  const height = Math.min(size.height, bottom - top)
  const x = rtl ? left : right - width
  const y = bottom - height
  if (!frame) return { left: x, top: y, width, height }

  const target = {
    left: frame.left - gap, right: frame.left + frame.width + gap,
    top: frame.top - gap, bottom: frame.top + frame.height + gap,
  }
  if (x >= target.right || x + width <= target.left || y >= target.bottom || bottom <= target.top) {
    return { left: x, top: y, width, height }
  }

  const regions = [
    { left, top, right: Math.min(right, target.left), bottom },
    { left: Math.max(left, target.right), top, right, bottom },
    { left, top: Math.max(top, target.bottom), right, bottom },
    { left, top, right, bottom: Math.min(bottom, target.top) },
  ]
  return regions.flatMap((region) => {
    const width = Math.min(size.width, region.right - region.left)
    const height = Math.min(size.height, region.bottom - region.top)
    const left = rtl ? region.left : region.right - width
    const top = region.bottom - height
    return width >= size.minWidth && height >= size.minHeight ? [{ left, top, width, height }] : []
  }).sort((a, b) => (b.width * b.height - a.width * a.height) ||
    (Math.abs(a.left - x) + Math.abs(a.top - y) - Math.abs(b.left - x) - Math.abs(b.top - y)))[0]
}
